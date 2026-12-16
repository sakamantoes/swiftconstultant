import { DataTypes } from 'sequelize';
import { STAFF_ROLES } from '../../constants/roles.js';

export async function up(queryInterface) {
    await queryInterface.addColumn('users', 'role', {
        type: DataTypes.ENUM(...STAFF_ROLES),
        allowNull: false,
        defaultValue: 'CUSTOMER_SUPPORT',
    });
}

export async function down(queryInterface) {
    await queryInterface.removeColumn('users', 'role');
}
