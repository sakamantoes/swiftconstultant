import { createServer } from 'node:http';
import app from './app.js';
import { envConfig } from './config/constant.js';
import { sequelize } from './config/db.js';
import { initializeChat } from './realtime/chat.js';

const server = createServer(app);
const io = initializeChat(server);

async function startServer() {
    await sequelize.authenticate();
    console.log('Database connection established.');

    server.listen(envConfig.PORT, () => {
        console.log(`Server listening on port http://localhost:${envConfig.PORT}`);
    });
}

async function shutdown(signal) {
    console.log(`${signal} received; closing server.`);
    io.close(async () => {
        try {
            await sequelize.close();
        } catch (error) {
            console.error('Database shutdown failed:', error.name);
            process.exitCode = 1;
        }
    });
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));

startServer().catch((error) => {
    console.error('Unable to start server:', error.name);
    io.close();
    sequelize.close().catch((closeError) => {
        console.error('Database shutdown failed:', closeError.name);
    });
    process.exitCode = 1;
});