import { UniqueConstraintError } from 'sequelize';

function handleConflict(res, error) {
    if (!(error instanceof UniqueConstraintError)) {
        return null;
    }

    return res.status(409).json({ message: 'A category with this slug already exists.' });
}

export function createCmsCategoryController(model, resourceName) {
    return {
        listPublic: async (req, res, next) => {
            try {
                const categories = await model.findAll({
                    where: { isActive: true },
                    order: [['sortOrder', 'ASC'], ['name', 'ASC']],
                });
                return res.status(200).json({ data: categories });
            } catch (error) {
                return next(error);
            }
        },

        listAdmin: async (req, res, next) => {
            try {
                const categories = await model.findAll({
                    order: [['sortOrder', 'ASC'], ['name', 'ASC']],
                });
                return res.status(200).json({ data: categories });
            } catch (error) {
                return next(error);
            }
        },

        create: async (req, res, next) => {
            try {
                const category = await model.create(req.validated.body);
                return res.status(201).json({ data: category });
            } catch (error) {
                const conflict = handleConflict(res, error);
                return conflict ?? next(error);
            }
        },

        update: async (req, res, next) => {
            try {
                const category = await model.findByPk(req.validated.params.id);
                if (!category) {
                    return res.status(404).json({ message: `${resourceName} not found.` });
                }

                await category.update(req.validated.body);
                return res.status(200).json({ data: category });
            } catch (error) {
                const conflict = handleConflict(res, error);
                return conflict ?? next(error);
            }
        },

        archive: async (req, res, next) => {
            try {
                const category = await model.findByPk(req.validated.params.id);
                if (!category) {
                    return res.status(404).json({ message: `${resourceName} not found.` });
                }

                await category.update({ isActive: false });
                return res.status(200).json({ data: category });
            } catch (error) {
                return next(error);
            }
        },
    };
}
