import { DataTypes } from 'sequelize';

export async function up(queryInterface) {
    await queryInterface.createTable('customers', {
        id: {
            type: DataTypes.UUID,
            allowNull: false,
            primaryKey: true,
        },
        first_name: {
            type: DataTypes.STRING(80),
            allowNull: false,
        },
        last_name: {
            type: DataTypes.STRING(80),
            allowNull: false,
        },
        email: {
            type: DataTypes.STRING(254),
            allowNull: false,
            unique: true,
        },
        phone: {
            type: DataTypes.STRING(32),
            allowNull: true,
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        updated_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
    });

    await queryInterface.addIndex('customers', ['phone'], {
        name: 'customers_phone_idx',
    });
}

export async function down(queryInterface) {
    await queryInterface.dropTable('customers');
}
