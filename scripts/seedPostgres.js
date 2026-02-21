require('dotenv').config();
const { Client } = require('pg');
const { v4: uuidv4 } = require('uuid');

const seedPostgresData = async () => {
    const client = new Client({
        user: process.env.PG_USER || 'postgres',
        host: process.env.PG_HOST || '127.0.0.1',
        database: process.env.PG_DB || 'analytics_bot_db',
        password: process.env.PG_PASSWORD || 'AnalyticsBot_PG_123!',
        port: process.env.PG_PORT || 5432,
    });

    try {
        await client.connect();
        console.log('Successfully connected to PostgreSQL.');

        // 1. Create Tables
        console.log('Creating tables if they do not exist...');
        const createRestaurantsTable = `
            CREATE TABLE IF NOT EXISTS restaurants (
                id UUID PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                cuisine VARCHAR(100),
                location VARCHAR(255),
                rating NUMERIC(3, 1),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;

        const createTransactionsTable = `
            CREATE TABLE IF NOT EXISTS transactions (
                id UUID PRIMARY KEY,
                restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
                amount NUMERIC(10, 2) NOT NULL,
                payment_method VARCHAR(50),
                transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;

        await client.query(createRestaurantsTable);
        await client.query(createTransactionsTable);

        // 2. Clear existing data
        console.log('Clearing existing data...');
        await client.query('DELETE FROM transactions');
        await client.query('DELETE FROM restaurants');

        // 3. Insert Dummy Restaurants
        console.log('Inserting dummy restaurants...');
        const r1_id = uuidv4();
        const r2_id = uuidv4();
        const r3_id = uuidv4();

        const insertRestaurants = `
            INSERT INTO restaurants (id, name, cuisine, location, rating) VALUES
            ($1, 'The Italian Place', 'Italian', 'Downtown', 4.5),
            ($2, 'Burger Joint', 'American', 'Uptown', 4.2),
            ($3, 'Sushi Haven', 'Japanese', 'Midtown', 4.8);
        `;
        await client.query(insertRestaurants, [r1_id, r2_id, r3_id]);

        // 4. Insert Dummy Transactions
        console.log('Inserting dummy transactions...');
        const insertTransactions = `
            INSERT INTO transactions (id, restaurant_id, amount, payment_method) VALUES
            ($1, $2, 150.50, 'Credit Card'),
            ($3, $2, 85.00, 'Cash'),
            ($4, $5, 25.99, 'Debit Card'),
            ($6, $5, 40.00, 'Mobile Wallet'),
            ($7, $8, 210.00, 'Credit Card');
        `;
        await client.query(insertTransactions, [
            uuidv4(), r1_id,
            uuidv4(),
            uuidv4(), r2_id,
            uuidv4(),
            uuidv4(), r3_id
        ]);

        console.log('PostgreSQL database seeded successfully.');
    } catch (error) {
        console.error('Error seeding PostgreSQL database:', error.message);
    } finally {
        await client.end();
    }
};

seedPostgresData();
