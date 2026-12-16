import { MediaAsset } from '../models/operations.models.js';

export async function listMedia(req, res, next) {
    try {
        const limit = Math.min(100, Math.max(1, Number(req.validated?.query?.limit) || 50));
        const assets = await MediaAsset.findAll({ limit, order: [['createdAt', 'DESC']] });
        return res.status(200).json({ data: assets });
    } catch (error) {
        return next(error);
    }
}

export async function registerMediaAsset(req, res, next) {
    try {
        const asset = await MediaAsset.create({
            ...req.validated.body,
            uploadedBy: req.user.id,
        });
        return res.status(201).json({
            data: {
                id: asset.id,
                url: asset.url,
                publicId: asset.publicId,
                originalFilename: asset.originalFilename,
                format: asset.format,
                bytes: asset.bytes,
                width: asset.width,
                height: asset.height,
            },
        });
    } catch (error) {
        return next(error);
    }
}
