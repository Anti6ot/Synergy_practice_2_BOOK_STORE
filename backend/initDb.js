const dbConfig = {
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'YourStrong!Passw0rd',
    server: process.env.DB_SERVER || 'localhost',
    database: process.env.DB_NAME || 'BookstoreDB',
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

// 🔍 ДОБАВЬТЕ ЭТУ СТРОКУ ДЛЯ ПРОВЕРКИ:
console.log('🔍 DEBUG БД:', {
    server: dbConfig.server,
    database: dbConfig.database,
    isDefaultPassword: dbConfig.password === 'YourStrong!Passw0rd' // Если true, значит docker-compose не передал пароль!
});