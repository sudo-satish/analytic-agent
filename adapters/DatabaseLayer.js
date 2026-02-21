const mongoAnalyticsAdapter = require('./MongoAnalyticsAdapter');
const sapHannaAnalyticsAdapter = require('./SAPHannaAnalyticsAdapter');
const postgresAnalyticsAdapter = require('./PostgresAnalyticsAdapter');

class DatabaseLayer {
    constructor() {
        // Here you can dynamically switch between databases.
        // For example, reading from an environment variable:
        // this.activeAdapter = process.env.ACTIVE_DB === 'postgres' ? postgresAnalyticsAdapter : ...

        // Let's default to MongoDB for now, but it's easily switchable
        this.activeAdapterStr = process.env.ACTIVE_DB || 'mongo';
    }

    get activeAdapter() {
        switch (this.activeAdapterStr.toLowerCase()) {
            case 'saphana':
            case 'hana':
                return sapHannaAnalyticsAdapter;
            case 'postgres':
            case 'postgresql':
            case 'pg':
                return postgresAnalyticsAdapter;
            case 'mongo':
            case 'mongodb':
            default:
                return mongoAnalyticsAdapter;
        }
    }

    /**
     * Executes the natural language query using the currently active database adapter.
     * @param {string} queryInNaturalLanguage 
     * @returns {Promise<any>}
     */
    async executeQuery(queryInNaturalLanguage) {
        console.log(`[DatabaseLayer] Routing query to active adapter: ${this.activeAdapterStr}`);
        return this.activeAdapter.executeQuery(queryInNaturalLanguage);
    }
}

module.exports = new DatabaseLayer();
