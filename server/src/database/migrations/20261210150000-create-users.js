import { DataTypes } from 'sequelize';

export async function up(queryInterface) {
    await queryInterface.createTable('users', {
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
        password_hash: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        last_login_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        password_changed_at: {
            type: DataTypes.DATE,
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
}

export async function down(queryInterface) {
    await queryInterface.dropTable('users');
}
