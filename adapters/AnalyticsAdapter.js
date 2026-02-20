/**
 * Base Analytics Adapter to define the interface for querying analytical data.
 * This pattern allows switching between data sources (MongoDB, SAP HANA, etc.)
 */
class AnalyticsAdapter {
    /**
     * Executes a given analytical query with parameters.
     * @param {string} queryName - The name of the predefined query to run.
     * @param {Object} params - Any required parameters for the query.
     * @returns {Promise<any>} - The query results.
     */
    async executeQuery(queryName, params = {}) {
        throw new Error("Method 'executeQuery(queryName, params)' must be implemented.");
    }
}

module.exports = AnalyticsAdapter;
