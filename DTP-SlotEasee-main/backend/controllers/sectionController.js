const pool = require('../config/db');

// Get all DTP sections with availability stats
exports.getAllSections = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        ds.*,
        COALESCE(SUM(CASE WHEN s.status = 'available' THEN 1 ELSE 0 END), 0) AS available_slots,
        COALESCE(SUM(CASE WHEN s.status = 'booked' THEN 1 ELSE 0 END), 0) AS booked_slots,
        COALESCE(SUM(CASE WHEN s.status = 'unavailable' THEN 1 ELSE 0 END), 0) AS unavailable_slots,
        COUNT(s.id) AS total_current_slots
      FROM dtp_sections ds
      LEFT JOIN slots s ON s.section_id = ds.id AND s.date >= date('now')
      GROUP BY ds.id
      ORDER BY ds.id
    `);
    res.json(rows);
  } catch (err) {
    console.error('Get sections error:', err);
    res.status(500).json({ error: 'Failed to fetch sections.' });
  }
};

// Get a single section with its slots
exports.getSectionById = async (req, res) => {
  try {
    const { id } = req.params;
    const { rows: sections } = await pool.query('SELECT * FROM dtp_sections WHERE id = $1', [id]);
    if (sections.length === 0) {
      return res.status(404).json({ error: 'Section not found.' });
    }
    res.json(sections[0]);
  } catch (err) {
    console.error('Get section error:', err);
    res.status(500).json({ error: 'Failed to fetch section.' });
  }
};

// Get slots for a section, optionally filtered by date
exports.getSectionSlots = async (req, res) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    let query, params;

    if (date) {
      query = `
        SELECT s.*, ds.name as section_name, ds.location
        FROM slots s
        JOIN dtp_sections ds ON ds.id = s.section_id
        WHERE s.section_id = $1 AND s.date = $2
        ORDER BY s.date, s.start_time
      `;
      params = [id, date];
    } else {
      query = `
        SELECT s.*, ds.name as section_name, ds.location
        FROM slots s
        JOIN dtp_sections ds ON ds.id = s.section_id
        WHERE s.section_id = $1 AND s.date >= date('now')
        ORDER BY s.date, s.start_time
      `;
      params = [id];
    }

    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('Get section slots error:', err);
    res.status(500).json({ error: 'Failed to fetch slots.' });
  }
};
