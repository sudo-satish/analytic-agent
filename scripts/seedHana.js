require('dotenv').config();
const hana = require('@sap/hana-client');
const { v4: uuidv4 } = require('uuid');

const seedHanaData = async () => {
    const connectionParams = {
        serverNode: `127.0.0.1:39015`,
        uid: process.env.HANA_USER || 'SYSTEM',
        pwd: process.env.HANA_PASSWORD || 'AnalyticsBot_123!',
        encrypt: false,
        sslValidateCertificate: false
    };

    const connection = hana.createConnection();

    try {
        await new Promise((resolve, reject) => {
            connection.connect(connectionParams, (err) => {
                if (err) return reject(err);
                resolve();
            });
        });

        console.log('Successfully connected to SAP HANA.');

        // 1. Create Tables
        console.log('Creating tables if they do not exist...');
        const createRestaurantsTable = `
            CREATE TABLE IF NOT EXISTS RESTAURANTS (
                ID VARCHAR(36) PRIMARY KEY,
                NAME NVARCHAR(255),
                CUISINE NVARCHAR(100),
                LOCATION NVARCHAR(255),
                RATING DECIMAL(3, 1),
                CREATED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `;

        const createTransactionsTable = `
            CREATE TABLE IF NOT EXISTS TRANSACTIONS (
                ID VARCHAR(36) PRIMARY KEY,
                RESTAURANT_ID VARCHAR(36),
                AMOUNT DECIMAL(10, 2),
                PAYMENT_METHOD NVARCHAR(50),
                TRANSACTION_DATE TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (RESTAURANT_ID) REFERENCES RESTAURANTS(ID)
            )
        `;

        await execQuery(connection, createRestaurantsTable);
        await execQuery(connection, createTransactionsTable);

        // 2. Clear existing data
        console.log('Clearing existing data...');
        await execQuery(connection, 'DELETE FROM TRANSACTIONS');
        await execQuery(connection, 'DELETE FROM RESTAURANTS');

        // 3. Insert Dummy Restaurants
        console.log('Inserting dummy restaurants...');
        const r1_id = uuidv4();
        const r2_id = uuidv4();
        const r3_id = uuidv4();

        const insertRestaurants = `
            INSERT INTO RESTAURANTS (ID, NAME, CUISINE, LOCATION, RATING) VALUES
            ('${r1_id}', 'The Italian Place', 'Italian', 'Downtown', 4.5),
            ('${r2_id}', 'Burger Joint', 'American', 'Uptown', 4.2),
            ('${r3_id}', 'Sushi Haven', 'Japanese', 'Midtown', 4.8)
        `;
        await execQuery(connection, insertRestaurants);

        // 4. Insert Dummy Transactions
        console.log('Inserting dummy transactions...');
        const insertTransactions = `
            INSERT INTO TRANSACTIONS (ID, RESTAURANT_ID, AMOUNT, PAYMENT_METHOD) VALUES
            ('${uuidv4()}', '${r1_id}', 150.50, 'Credit Card'),
            ('${uuidv4()}', '${r1_id}', 85.00, 'Cash'),
            ('${uuidv4()}', '${r2_id}', 25.99, 'Debit Card'),
            ('${uuidv4()}', '${r2_id}', 40.00, 'Mobile Wallet'),
            ('${uuidv4()}', '${r3_id}', 210.00, 'Credit Card')
        `;
        await execQuery(connection, insertTransactions);

        console.log('SAP HANA database seeded successfully.');
    } catch (error) {
        console.error('Error seeding SAP HANA database:', error.message);
    } finally {
        connection.disconnect();
    }
};

const execQuery = (connection, sql) => {
    return new Promise((resolve, reject) => {
        connection.exec(sql, (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
};

seedHanaData();
