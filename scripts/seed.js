require('dotenv').config();
const mongoose = require('mongoose');
const Restaurant = require('../models/Restaurant');
const Transaction = require('../models/Transaction');

const seedData = async () => {
    try {
        const mongoURI = process.env.MONGO_URI;
        if (!mongoURI) {
            console.error('MONGO_URI is missing in .env file');
            process.exit(1);
        }

        await mongoose.connect(mongoURI);
        console.log('Successfully connected to MongoDB.');

        // 1. Clear existing data
        console.log('Clearing existing Restaurant and Transaction collections...');
        await Restaurant.deleteMany({});
        await Transaction.deleteMany({});

        // 2. Insert dummy restaurants
        console.log('Inserting dummy restaurants...');
        const restaurants = await Restaurant.insertMany([
            {
                name: 'The Italian Place',
                cuisine: 'Italian',
                location: 'Downtown',
                rating: 4.5
            },
            {
                name: 'Burger Joint',
                cuisine: 'American',
                location: 'Uptown',
                rating: 4.2
            },
            {
                name: 'Sushi Haven',
                cuisine: 'Japanese',
                location: 'Midtown',
                rating: 4.8
            }
        ]);
        console.log(`Inserted ${restaurants.length} restaurants.`);

        // 3. Insert dummy transactions
        console.log('Inserting dummy transactions...');
        const transactions = [
            {
                restaurantId: restaurants[0]._id, // The Italian Place
                amount: 150.50,
                paymentMethod: 'Credit Card'
            },
            {
                restaurantId: restaurants[0]._id, // The Italian Place
                amount: 85.00,
                paymentMethod: 'Cash'
            },
            {
                restaurantId: restaurants[1]._id, // Burger Joint
                amount: 25.99,
                paymentMethod: 'Debit Card'
            },
            {
                restaurantId: restaurants[1]._id, // Burger Joint
                amount: 40.00,
                paymentMethod: 'Mobile Wallet'
            },
            {
                restaurantId: restaurants[2]._id, // Sushi Haven
                amount: 210.00,
                paymentMethod: 'Credit Card'
            }
        ];

        await Transaction.insertMany(transactions);
        console.log(`Inserted ${transactions.length} transactions.`);

        console.log('Database seeded successfully.');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding database:', error);
        process.exit(1);
    }
};

seedData();
