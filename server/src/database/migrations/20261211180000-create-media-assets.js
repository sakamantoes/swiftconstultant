import { DataTypes } from 'sequelize';

export async function up(queryInterface) {
    await queryInterface.createTable('media_assets', {
        id: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
        uploaded_by: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: 'users', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
        },
        public_id: { type: DataTypes.STRING(255), allowNull: false, unique: true },
        url: { type: DataTypes.STRING(2048), allowNull: false },
        original_filename: { type: DataTypes.STRING(255), allowNull: false },
        format: { type: DataTypes.STRING(16), allowNull: false },
        bytes: { type: DataTypes.INTEGER, allowNull: false },
        width: { type: DataTypes.INTEGER, allowNull: false },
        height: { type: DataTypes.INTEGER, allowNull: false },
        created_at: { type: DataTypes.DATE, allowNull: false },
        updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex('media_assets', ['uploaded_by', 'created_at'], {
        name: 'media_assets_uploader_created_idx',
    });
}

export async function down(queryInterface) {
    await queryInterface.dropTable('media_assets');
}
