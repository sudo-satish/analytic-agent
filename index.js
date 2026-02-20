require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const app = express();
const port = process.env.PORT || 3000;

// Middleware to parse JSON
app.use(express.json());
// Middleware to parse URL-encoded bodies (form data)
app.use(express.urlencoded({ extended: true }));

// Get MongoDB connection string from environment variables
const mongoURI = process.env.MONGO_URI;

mongoose.connect(mongoURI)
    .then(() => {
        console.log('Successfully connected to MongoDB.');

        // Import and use routes
        const conversationRoutes = require('./routes/conversationRoutes');
        app.use('/api/conversations', conversationRoutes);

        console.log('Mongoose is ready to use.');

        app.get('/', (req, res) => {
            res.json({ message: 'AnalyticsBot API is running' });
        });

        app.listen(port, () => {
            console.log(`Server is running on port ${port}`);
        });
    })
    .catch((err) => {
        console.error('Error connecting to MongoDB:', err);
    });
