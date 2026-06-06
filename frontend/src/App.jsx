// App.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";

const API_URL = "http://localhost:5000/api";

function App() {
  const [role, setRole] = useState("user"); // 'user' или 'admin'
  const [books, setBooks] = useState([]);
  const [sortBy, setSortBy] = useState("");

  // Загрузка книг при монтировании или изменении сортировки
  useEffect(() => {
    fetchBooks();
  }, [sortBy]);

  const fetchBooks = async () => {
    try {
      const response = await axios.get(`${API_URL}/books`, {
        params: { sortBy },
      });
      setBooks(response.data);
    } catch (error) {
      console.error("Ошибка загрузки книг", error);
    }
  };

  return (
    <div style={{ padding: "20px", fontFamily: "Arial, sans-serif" }}>
      <header
        style={{
          marginBottom: "20px",
          borderBottom: "1px solid #ccc",
          paddingBottom: "10px",
        }}>
        <h1>📚 Web-Книжный Магазин</h1>
        <button
          onClick={() => setRole("user")}
          style={{ marginRight: "10px", padding: "8px 16px" }}>
          Интерфейс Пользователя
        </button>
        <button
          onClick={() => setRole("admin")}
          style={{ padding: "8px 16px" }}>
          Интерфейс Администратора
        </button>
      </header>

      {role === "user" ? (
        <UserInterface
          books={books}
          sortBy={sortBy}
          setSortBy={setSortBy}
          fetchBooks={fetchBooks}
        />
      ) : (
        <AdminInterface fetchBooks={fetchBooks} />
      )}
    </div>
  );
}

// === КОМПОНЕНТ ПОЛЬЗОВАТЕЛЯ ===
function UserInterface({ books, sortBy, setSortBy, fetchBooks }) {
  const handleTransaction = async (bookId, type, duration = null) => {
    try {
      const payload = { bookId, type, duration };
      const response = await axios.post(`${API_URL}/transaction`, payload);
      alert(response.data.message);
      fetchBooks(); // Обновить список после изменения статуса
    } catch (error) {
      alert(error.response?.data?.error || "Ошибка операции");
    }
  };

  return (
    <div>
      <div style={{ marginBottom: "20px" }}>
        <label>Сортировать по: </label>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{ padding: "5px" }}>
          <option value="">Без сортировки</option>
          <option value="category">Категории</option>
          <option value="author">Автора</option>
          <option value="year">Года написания</option>
        </select>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
          gap: "20px",
        }}>
        {books.map((book) => (
          <div
            key={book.id}
            style={{
              border: "1px solid #ddd",
              padding: "15px",
              borderRadius: "8px",
            }}>
            <h3>{book.title}</h3>
            <p>
              <strong>Автор:</strong> {book.author}
            </p>
            <p>
              <strong>Категория:</strong> {book.category}
            </p>
            <p>
              <strong>Год:</strong> {book.year}
            </p>
            <p>
              <strong>Цена:</strong> {book.price} ₽
            </p>
            <p>
              <strong>Статус:</strong>{" "}
              <span
                style={{
                  color: book.status === "available" ? "green" : "red",
                }}>
                {book.status}
              </span>
            </p>

            {book.status === "available" && (
              <div style={{ marginTop: "10px" }}>
                {book.isForSale && (
                  <button
                    onClick={() => handleTransaction(book.id, "buy")}
                    style={{
                      marginRight: "5px",
                      padding: "5px 10px",
                      background: "#4CAF50",
                      color: "white",
                      border: "none",
                      cursor: "pointer",
                    }}>
                    Купить
                  </button>
                )}
                {book.isForRent && (
                  <select
                    onChange={(e) =>
                      e.target.value &&
                      handleTransaction(book.id, "rent", e.target.value)
                    }
                    defaultValue="">
                    <option value="" disabled>
                      Взять в аренду
                    </option>
                    <option value="2_weeks">2 недели</option>
                    <option value="1_month">1 месяц</option>
                    <option value="3_months">3 месяца</option>
                  </select>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// === КОМПОНЕНТ АДМИНИСТРАТОРА ===
function AdminInterface({ fetchBooks }) {
  const [reminders, setReminders] = useState([]);
  const [newBook, setNewBook] = useState({
    title: "",
    author: "",
    category: "",
    year: "",
    price: "",
    isForSale: true,
    isForRent: true,
  });

  // Загрузка напоминаний при монтировании
  useEffect(() => {
    fetchReminders();
    const interval = setInterval(fetchReminders, 60000); // Проверка каждую минуту (автоматизация)
    return () => clearInterval(interval);
  }, []);

  const fetchReminders = async () => {
    try {
      const res = await axios.get(`${API_URL}/admin/reminders`);
      setReminders(res.data);
    } catch (error) {
      console.error("Ошибка загрузки напоминаний", error);
    }
  };

  const handleAddBook = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/admin/books`, {
        ...newBook,
        year: Number(newBook.year),
        price: Number(newBook.price),
      });
      alert("Книга добавлена");
      fetchBooks();
      setNewBook({
        title: "",
        author: "",
        category: "",
        year: "",
        price: "",
        isForSale: true,
        isForRent: true,
      });
    } catch (error) {
      alert("Ошибка добавления");
    }
  };

  const toggleStatus = async (bookId, field, currentValue) => {
    try {
      await axios.put(`${API_URL}/admin/books/${bookId}`, {
        [field]: !currentValue,
      });
      fetchBooks();
    } catch (error) {
      alert("Ошибка обновления");
    }
  };

  return (
    <div>
      <h2>Панель Администратора</h2>

      {/* Блок напоминаний */}
      <div
        style={{
          background: "#fff3cd",
          padding: "15px",
          borderRadius: "8px",
          marginBottom: "20px",
          border: "1px solid #ffeeba",
        }}>
        <h3>⚠️ Напоминания об окончании аренды</h3>
        {reminders.length === 0 ? (
          <p>Нет срочных возвратов.</p>
        ) : (
          <ul>
            {reminders.map((r) => (
              <li key={r.RentalId}>
                Пользователь <strong>{r.UserId}</strong> должен вернуть "
                <strong>{r.BookTitle}</strong>" через {r.DaysLeft} дн. (до{" "}
                {new Date(r.EndDate).toLocaleDateString("ru-RU")})
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Форма добавления книги */}
      <form
        onSubmit={handleAddBook}
        style={{
          marginBottom: "30px",
          padding: "15px",
          border: "1px solid #ccc",
          borderRadius: "8px",
        }}>
        <h3>Добавить новую книгу</h3>
        <input
          placeholder="Название"
          value={newBook.title}
          onChange={(e) => setNewBook({ ...newBook, title: e.target.value })}
          required
          style={{ marginRight: "10px", padding: "5px" }}
        />
        <input
          placeholder="Автор"
          value={newBook.author}
          onChange={(e) => setNewBook({ ...newBook, author: e.target.value })}
          required
          style={{ marginRight: "10px", padding: "5px" }}
        />
        <input
          placeholder="Категория"
          value={newBook.category}
          onChange={(e) => setNewBook({ ...newBook, category: e.target.value })}
          required
          style={{ marginRight: "10px", padding: "5px" }}
        />
        <input
          type="number"
          placeholder="Год"
          value={newBook.year}
          onChange={(e) => setNewBook({ ...newBook, year: e.target.value })}
          required
          style={{ marginRight: "10px", padding: "5px", width: "60px" }}
        />
        <input
          type="number"
          placeholder="Цена"
          value={newBook.price}
          onChange={(e) => setNewBook({ ...newBook, price: e.target.value })}
          required
          style={{ marginRight: "10px", padding: "5px", width: "80px" }}
        />
        <label style={{ marginRight: "10px" }}>
          <input
            type="checkbox"
            checked={newBook.isForSale}
            onChange={(e) =>
              setNewBook({ ...newBook, isForSale: e.target.checked })
            }
          />{" "}
          Продажа
        </label>
        <label style={{ marginRight: "10px" }}>
          <input
            type="checkbox"
            checked={newBook.isForRent}
            onChange={(e) =>
              setNewBook({ ...newBook, isForRent: e.target.checked })
            }
          />{" "}
          Аренда
        </label>
        <button
          type="submit"
          style={{
            padding: "6px 12px",
            background: "#007bff",
            color: "white",
            border: "none",
            cursor: "pointer",
          }}>
          Добавить
        </button>
      </form>

      {/* Таблица управления */}
      <h3>Управление книгами</h3>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: "#f2f2f2" }}>
            <th style={{ padding: "8px", border: "1px solid #ddd" }}>ID</th>
            <th style={{ padding: "8px", border: "1px solid #ddd" }}>
              Название
            </th>
            <th style={{ padding: "8px", border: "1px solid #ddd" }}>Цена</th>
            <th style={{ padding: "8px", border: "1px solid #ddd" }}>Статус</th>
            <th style={{ padding: "8px", border: "1px solid #ddd" }}>
              Действия
            </th>
          </tr>
        </thead>
        <tbody>
          {/* Для краткости здесь отображается упрощенный список. В реальном проекте здесь будет маппинг всех книг с кнопками редактирования */}
          <tr>
            <td colSpan="5" style={{ textAlign: "center", padding: "20px" }}>
              <em>
                (Здесь выводится список книг с кнопками "Изменить цену",
                "Сделать недоступным", "Удалить". Логика аналогична
                handleAddBook через PUT/DELETE запросы)
              </em>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default App;
