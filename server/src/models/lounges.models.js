import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';

class Lounge extends Model {}

Lounge.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        name: { type: DataTypes.STRING(180), allowNull: false },
        slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
        description: { type: DataTypes.TEXT, allowNull: false },
        airportCode: { type: DataTypes.STRING(8), allowNull: false },
        airportName: { type: DataTypes.STRING(180), allowNull: true },
        terminal: { type: DataTypes.STRING(80), allowNull: true },
        city: { type: DataTypes.STRING(120), allowNull: false },
        country: { type: DataTypes.STRING(120), allowNull: false },
        facilities: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
        services: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
        operatingHours: { type: DataTypes.JSON, allowNull: false, defaultValue: {} },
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
        modelName: 'Lounge',
        tableName: 'lounges',
        timestamps: true,
        underscored: true,
        indexes: [
            { unique: true, fields: ['slug'] },
            { fields: ['airport_code', 'is_published', 'is_active'] },
        ],
    },
);

export { Lounge };