const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sql = require('mssql');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const dbConfig = {
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'StrongPass123!',
    server: process.env.DB_SERVER || 'db', 
    database: process.env.DB_NAME || 'BookstoreDB',
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

// Проверка: если здесь все еще 'localhost', значит .env не подключился
console.log('🔌 Попытка подключения к БД:', { 
    server: process.env.DB_SERVER, 
    db: process.env.DB_NAME 
});

let pool;

sql.connect(dbConfig).then(() => {
    pool = new sql.ConnectionPool(dbConfig);
    console.log('✅ Успешно подключено к базе данных MSSQL!');
}).catch(err => {
    console.error('❌ КРИТИЧЕСКАЯ ОШИБКА подключения к БД:', err.message);
});

//API ДЛЯ ПОЛЬЗОВАТЕЛЯ

app.get("/api/books", async (req, res) => {
  try {
    const { sortBy } = req.query;
    let orderByClause = "Id ASC";

    const allowedSortColumns = {
      year: "Year ASC",
      author: "Author ASC",
      category: "Category ASC",
    };

    if (allowedSortColumns[sortBy]) {
      orderByClause = allowedSortColumns[sortBy];
    }

    const request = pool.request();
    const result = await request.query(
      `SELECT * FROM Books ORDER BY ${orderByClause}`
    );

    res.json(result.recordset);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Ошибка при получении книг", details: error.message });
  }
});

//  Покупка или аренда книги
app.post("/api/transaction", async (req, res) => {
  const { bookId, type, duration } = req.body;
  const userId = "User_123";

  try {
    const transaction = new sql.Transaction(pool);
    await transaction.begin();

    const bookCheck = await transaction
      .request()
      .input("bookId", sql.Int, bookId)
      .query(
        "SELECT Status, IsForSale, IsForRent FROM Books WHERE Id = @bookId"
      );

    const book = bookCheck.recordset[0];
    if (!book) {
      await transaction.rollback();
      return res.status(404).json({ error: "Книга не найдена" });
    }
    if (book.Status !== "available") {
      await transaction.rollback();
      return res.status(400).json({ error: "Книга недоступна" });
    }

    if (type === "buy") {
      if (!book.IsForSale) {
        await transaction.rollback();
        return res.status(400).json({ error: "Книга только для аренды" });
      }
      await transaction
        .request()
        .input("bookId", sql.Int, bookId)
        .query("UPDATE Books SET Status = 'sold' WHERE Id = @bookId");

      await transaction.commit();
      return res.json({ message: "Книга успешно куплена" });
    } else if (type === "rent") {
      if (!book.IsForRent) {
        await transaction.rollback();
        return res.status(400).json({ error: "Книга не доступна для аренды" });
      }

      const startDate = new Date();
      const endDate = new Date(startDate);
      if (duration === "2_weeks") endDate.setDate(startDate.getDate() + 14);
      else if (duration === "1_month")
        endDate.setMonth(startDate.getMonth() + 1);
      else if (duration === "3_months")
        endDate.setMonth(startDate.getMonth() + 3);

      await transaction
        .request()
        .input("bookId", sql.Int, bookId)
        .input("userId", sql.NVarChar, userId)
        .input("startDate", sql.DateTime, startDate)
        .input("endDate", sql.DateTime, endDate)
        .input("durationType", sql.NVarChar, duration)
        .query(`INSERT INTO Rentals (BookId, UserId, StartDate, EndDate, DurationType) 
                        VALUES (@bookId, @userId, @startDate, @endDate, @durationType)`);

      await transaction
        .request()
        .input("bookId", sql.Int, bookId)
        .query("UPDATE Books SET Status = 'rented' WHERE Id = @bookId");

      await transaction.commit();
      return res.json({ message: "Книга успешно взята в аренду" });
    }

    await transaction.rollback();
    res.status(400).json({ error: "Неверный тип операции" });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Ошибка транзакции", details: error.message });
  }
});

// API ДЛЯ АДМИНИСТРАТОРА

app.post("/api/admin/books", async (req, res) => {
  try {
    const { title, author, category, year, price, isForSale, isForRent } =
      req.body;
    const result = await pool
      .request()
      .input("title", sql.NVarChar, title)
      .input("author", sql.NVarChar, author)
      .input("category", sql.NVarChar, category)
      .input("year", sql.Int, year)
      .input("price", sql.Decimal(10, 2), price)
      .input("isForSale", sql.Bit, isForSale)
      .input("isForRent", sql.Bit, isForRent)
      .query(`INSERT INTO Books (Title, Author, Category, Year, Price, IsForSale, IsForRent) 
                    OUTPUT INSERTED.* 
                    VALUES (@title, @author, @category, @year, @price, @isForSale, @isForRent)`);

    res.json(result.recordset[0]);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Ошибка добавления книги", details: error.message });
  }
});

app.put("/api/admin/books/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { price, status, isForSale, isForRent } = req.body;

    let query = "UPDATE Books SET ";
    const updates = [];
    const request = pool.request().input("id", sql.Int, id);

    if (price !== undefined) {
      updates.push("Price = @price");
      request.input("price", sql.Decimal(10, 2), price);
    }
    if (status !== undefined) {
      updates.push("Status = @status");
      request.input("status", sql.NVarChar, status);
    }
    if (isForSale !== undefined) {
      updates.push("IsForSale = @isForSale");
      request.input("isForSale", sql.Bit, isForSale);
    }
    if (isForRent !== undefined) {
      updates.push("IsForRent = @isForRent");
      request.input("isForRent", sql.Bit, isForRent);
    }

    if (updates.length === 0)
      return res.status(400).json({ error: "Нет данных для обновления" });

    query += updates.join(", ") + " WHERE Id = @id";
    await request.query(query);

    res.json({ message: "Книга успешно обновлена" });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Ошибка обновления", details: error.message });
  }
});

app.delete("/api/admin/books/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await pool
      .request()
      .input("id", sql.Int, id)
      .query("DELETE FROM Books WHERE Id = @id");
    res.json({ message: "Книга удалена" });
  } catch (error) {
    res.status(500).json({ error: "Ошибка удаления", details: error.message });
  }
});

app.get("/api/admin/reminders", async (req, res) => {
  try {
    const today = new Date();
    const reminderThreshold = new Date(today);
    reminderThreshold.setDate(today.getDate() + 3);

    const result = await pool
      .request()
      .input("today", sql.DateTime, today)
      .input("threshold", sql.DateTime, reminderThreshold).query(`
                SELECT 
                    r.Id as RentalId, 
                    b.Title as BookTitle, 
                    r.UserId, 
                    r.EndDate,
                    DATEDIFF(day, GETDATE(), r.EndDate) as DaysLeft
                FROM Rentals r
                JOIN Books b ON r.BookId = b.Id
                WHERE r.EndDate <= @threshold AND r.EndDate >= @today
            `);

    res.json(result.recordset);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Ошибка получения напоминаний", details: error.message });
  }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
