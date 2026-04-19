function parseJsonField(value, fallback) {
  if (value == null) return fallback;
  if (typeof value !== "string") return value;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function serializeDataset(dataset) {
  return {
    id: dataset.id,
    name: dataset.name,
    description: dataset.description,
    format: dataset.format,
    size: dataset.size,
    rows: dataset.rows_count,
    columns: dataset.columns_count,
    tags: parseJsonField(dataset.tags, []),
    uploadDate: dataset.uploadDate,
    uploadedBy: dataset.uploadedBy,
  };
}

function normalizeDataset(body) {
  return {
    id: body.id,
    name: body.name,
    description: body.description,
    format: body.format,
    size: body.size,
    rows: String(body.rows ?? "N/A"),
    columns: String(body.columns ?? body.cols ?? "N/A"),
    tags: Array.isArray(body.tags) ? body.tags : [],
    uploadDate: body.uploadDate,
    uploadedBy: body.uploadedBy,
  };
}

export function createDatasetsService({ db }) {
  function getDatasets() {
    return db
      .prepare("SELECT * FROM datasets ORDER BY uploadDate DESC, name ASC")
      .all()
      .map(serializeDataset);
  }

  function upsertDataset(body) {
    const dataset = normalizeDataset(body);
    db.prepare(
      `INSERT INTO datasets (
        id, name, description, format, size, rows_count, columns_count, tags, uploadDate, uploadedBy
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        description = excluded.description,
        format = excluded.format,
        size = excluded.size,
        rows_count = excluded.rows_count,
        columns_count = excluded.columns_count,
        tags = excluded.tags,
        uploadDate = excluded.uploadDate,
        uploadedBy = excluded.uploadedBy`,
    ).run(
      dataset.id,
      dataset.name,
      dataset.description,
      dataset.format,
      dataset.size,
      dataset.rows,
      dataset.columns,
      JSON.stringify(dataset.tags),
      dataset.uploadDate,
      dataset.uploadedBy,
    );

    return dataset;
  }

  function deleteDataset(datasetId) {
    const existing = db.prepare("SELECT id FROM datasets WHERE id = ?").get(datasetId);
    if (!existing) {
      return { error: { status: 404, detail: "Dataset not found" } };
    }

    db.prepare("DELETE FROM datasets WHERE id = ?").run(datasetId);
    return { payload: { message: "Dataset deleted successfully" } };
  }

  return {
    deleteDataset,
    getDatasets,
    upsertDataset,
  };
}
