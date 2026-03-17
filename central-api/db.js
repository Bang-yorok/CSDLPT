// central-api/db.js
const sql = require('mssql');
require('dotenv').config();

const config = {
    server: process.env.DB_SERVER,
    database: process.env.DB_DATABASE,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: {
        encrypt: false, // nếu dùng Azure đặt true
        trustServerCertificate: true // cho local
    }
};

let pool = null;

async function getConnection() {
    try {
        if (pool) {
            console.log('Reusing existing connection pool');
            return pool;
        }
        pool = await sql.connect(config);
        console.log('Connected to SQL Server (Central)');
        return pool;
    } catch (err) {
        console.error('Database connection failed:', err);
        throw err;
    }
}

module.exports = { getConnection, sql };