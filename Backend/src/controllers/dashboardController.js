/*
 * Inventory Management System
 * HTTP request and response
 * Backend/src/controllers/dashboard.controller
 */

const countRecords = async (model) => {
	if (!model) return 0;
	if (typeof model.countDocuments === 'function') return model.countDocuments();
	if (typeof model.count === 'function') return model.count();
	throw new TypeError('Dashboard models must provide countDocuments() or count().');
};

const getDashboard = async (req, res) => {
	const models = req.app?.locals?.dashboardModels;

	if (!models || typeof models !== 'object') {
		return res.status(503).json({
			success: false,
			message: 'Dashboard data is not configured.',
		});
	}

	try {
		const entries = Object.entries(models).filter(([, model]) => model);
		const counts = await Promise.all(entries.map(([, model]) => countRecords(model)));
		const totals = Object.fromEntries(
			entries.map(([name], index) => [name, counts[index]])
		);

		return res.status(200).json({
			success: true,
			data: {
				totals,
				generatedAt: new Date().toISOString(),
			},
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: 'Unable to load dashboard data.',
		});
	}
};

module.exports = { getDashboard };


