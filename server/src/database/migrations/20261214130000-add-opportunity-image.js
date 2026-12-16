import { DataTypes } from 'sequelize';

export async function up(queryInterface) {
    await queryInterface.addColumn('opportunities', 'image_url', {
        type: DataTypes.STRING(2048),
        allowNull: true,
    });
}

export async function down(queryInterface) {
    await queryInterface.removeColumn('opportunities', 'image_url');
}
