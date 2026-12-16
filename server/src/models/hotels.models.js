import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';

class Hotel extends Model {}

Hotel.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        name: { type: DataTypes.STRING(180), allowNull: false },
        slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
        description: { type: DataTypes.TEXT, allowNull: false },
        country: { type: DataTypes.STRING(120), allowNull: false },
        city: { type: DataTypes.STRING(120), allowNull: false },
        address: { type: DataTypes.STRING(500), allowNull: true },
        facilities: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
        roomTypes: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
        imageUrls: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
        priceFromKobo: { type: DataTypes.INTEGER, allowNull: true },
        currency: {
            type: DataTypes.ENUM('NGN', 'USD', 'GBP', 'EUR'),
            allowNull: false,
            defaultValue: 'NGN',
        },
        contactPhone: { type: DataTypes.STRING(32), allowNull: true },
        contactEmail: { type: DataTypes.STRING(254), allowNull: true },
        isPublished: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isFeatured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        publishedAt: { type: DataTypes.DATE, allowNull: true },
        archivedAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
        sequelize,
        modelName: 'Hotel',
        tableName: 'hotels',
        timestamps: true,
        underscored: true,
        indexes: [
            { unique: true, fields: ['slug'] },
            { fields: ['country', 'city', 'is_published', 'is_active'] },
        ],
    },
);

export { Hotel };