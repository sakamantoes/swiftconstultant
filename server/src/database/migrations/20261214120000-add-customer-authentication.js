import { DataTypes } from 'sequelize';

export async function up(queryInterface) {
    await queryInterface.addColumn('customers', 'password_hash', {
        type: DataTypes.STRING(255),
        allowNull: true,
    });
    await queryInterface.addColumn('customers', 'email_verified_at', {
        type: DataTypes.DATE,
        allowNull: true,
    });
    await queryInterface.addColumn('customers', 'email_verification_token_hash', {
        type: DataTypes.STRING(64),
        allowNull: true,
    });
    await queryInterface.addColumn('customers', 'email_verification_expires_at', {
        type: DataTypes.DATE,
        allowNull: true,
    });
    await queryInterface.addColumn('customers', 'password_reset_token_hash', {
        type: DataTypes.STRING(64),
        allowNull: true,
    });
    await queryInterface.addColumn('customers', 'password_reset_expires_at', {
        type: DataTypes.DATE,
        allowNull: true,
    });
    await queryInterface.addIndex('customers', ['email_verification_token_hash'], {
        name: 'customers_email_verification_token_idx',
    });
    await queryInterface.addIndex('customers', ['password_reset_token_hash'], {
        name: 'customers_password_reset_token_idx',
    });
}

export async function down(queryInterface) {
    await queryInterface.removeIndex('customers', 'customers_password_reset_token_idx');
    await queryInterface.removeIndex('customers', 'customers_email_verification_token_idx');
    await queryInterface.removeColumn('customers', 'password_reset_expires_at');
    await queryInterface.removeColumn('customers', 'password_reset_token_hash');
    await queryInterface.removeColumn('customers', 'email_verification_expires_at');
    await queryInterface.removeColumn('customers', 'email_verification_token_hash');
    await queryInterface.removeColumn('customers', 'email_verified_at');
    await queryInterface.removeColumn('customers', 'password_hash');
}
