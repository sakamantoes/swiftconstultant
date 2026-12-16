import { DataTypes } from 'sequelize';

export async function up(queryInterface) {
    await queryInterface.changeColumn('users', 'specialties', {
        type: DataTypes.TEXT,
        allowNull: true,
    });
}

export async function down(queryInterface) {
    await queryInterface.changeColumn('users', 'specialties', {
        type: DataTypes.JSON,
        allowNull: true,
    });
}
