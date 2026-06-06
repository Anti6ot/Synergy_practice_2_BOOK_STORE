-- init.sql
USE master;
GO
IF DB_ID('BookstoreDB') IS NULL
BEGIN
    CREATE DATABASE BookstoreDB;
END
GO
USE BookstoreDB;
GO

IF OBJECT_ID('dbo.Rentals', 'U') IS NULL
BEGIN
    CREATE TABLE Rentals (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        BookId INT FOREIGN KEY REFERENCES Books(Id),
        UserId NVARCHAR(100) NOT NULL,
        StartDate DATETIME NOT NULL,
        EndDate DATETIME NOT NULL,
        DurationType NVARCHAR(20) NOT NULL
    );
END

IF OBJECT_ID('dbo.Books', 'U') IS NULL
BEGIN
    CREATE TABLE Books (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        Title NVARCHAR(255) NOT NULL,
        Author NVARCHAR(255) NOT NULL,
        Category NVARCHAR(100) NOT NULL,
        Year INT NOT NULL,
        Price DECIMAL(10, 2) NOT NULL,
        Status NVARCHAR(20) DEFAULT 'available',
        IsForSale BIT DEFAULT 1,
        IsForRent BIT DEFAULT 1
    );

    -- Добавляем тестовые данные, если таблица пуста
    IF NOT EXISTS (SELECT 1 FROM Books)
    BEGIN
        INSERT INTO Books (Title, Author, Category, Year, Price, Status, IsForSale, IsForRent)
        VALUES 
        ('1984', 'Джордж Оруэлл', 'Антиутопия', 1949, 500.00, 'available', 1, 1),
        ('Мастер и Маргарита', 'Михаил Булгаков', 'Роман', 1967, 700.00, 'available', 1, 1),
        ('Грокаем алгоритмы', 'Бхаргава Адитья', 'Бесцеллер', 
2025, 1800.00, 'available', 1, 0),
    ('К себе самому', 'Марк Аврелий', 'Бесцеллер', 
2025, 1800.00, 'available', 1, 0),
 ('Результативный тайм-менеджмент', 'Брайан Трейси', 'Бесцеллер', 
2025, 1800.00, 'available', 1, 0);
    END
END
GO