# 1. Запускаем SQL Server в фоновом режиме
/opt/mssql/bin/sqlservr &
PID=$!

# 2. Ждем, пока SQL Server станет доступен
echo "Ожидание запуска SQL Server..."
for i in {1..30}; do
    /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -Q "SELECT 1" > /dev/null 2>&1
    if [ $? -eq 0 ]; then
        echo "SQL Server успешно запущен!"
        break
    fi
    sleep 2
done

# 3. Выполняем скрипт инициализации
if [ -f /docker-entrypoint-initdb.d/init.sql ]; then
    echo "Выполнение скрипта инициализации init.sql..."
    /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -i /docker-entrypoint-initdb.d/init.sql
    echo "Инициализация базы данных завершена!"
fi

# 4. Удерживаем контейнер работающим
wait $PID