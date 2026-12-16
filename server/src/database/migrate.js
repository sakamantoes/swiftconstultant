import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDirectory = path.join(__dirname, 'migrations');
const metadataTable = 'SequelizeMeta';

async function runMigrations() {
    await sequelize.authenticate();

    const queryInterface = sequelize.getQueryInterface();
    const tables = await queryInterface.showAllTables();
    const hasMetadataTable = tables.some((table) => {
        const tableName = typeof table === 'string' ? table : table.tableName ?? table.name;
        return tableName?.toLowerCase() === metadataTable.toLowerCase();
    });

    if (!hasMetadataTable) {
        await queryInterface.createTable(metadataTable, {
            name: {
                type: DataTypes.STRING(255),
                allowNull: false,
                primaryKey: true,
            },
        });
    }

    const [appliedRows] = await sequelize.query(`SELECT name FROM \`${metadataTable}\``);
    const appliedMigrations = new Set(appliedRows.map((row) => row.name));
    const migrationFiles = (await readdir(migrationsDirectory))
        .filter((fileName) => fileName.endsWith('.js'))
        .sort();

    for (const fileName of migrationFiles) {
        if (appliedMigrations.has(fileName)) {
            continue;
        }

        const migrationUrl = pathToFileURL(path.join(migrationsDirectory, fileName)).href;
        const migration = await import(migrationUrl);

        if (typeof migration.up !== 'function') {
            throw new Error(`Migration ${fileName} does not export an up function.`);
        }

        await migration.up(queryInterface);
        await queryInterface.bulkInsert(metadataTable, [{ name: fileName }]);
        console.log(`Applied migration: ${fileName}`);
    }
}

try {
    await runMigrations();
} catch (error) {
    console.error('Database migration failed:', error);
    process.exitCode = 1;
} finally {
    await sequelize.close();
}
