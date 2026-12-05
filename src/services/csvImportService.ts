import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export type CsvImportEntity =
  | 'students'
  | 'faculty'
  | 'departments'
  | 'branches'
  | 'subjects'
  | 'faculty_subjects';

export interface CsvRowError {
  row: number;
  reason: string;
}

export interface CsvImportReport {
  entity: CsvImportEntity;
  totalRows: number;
  validRows: number;
  importedCount: number;
  duplicates: string[];
  errors: CsvRowError[];
  message: string;
}

const REQUIRED_COLUMNS: Record<CsvImportEntity, { required: string[]; uniqueKey: string }> = {
  students: {
    required: ['enrollment_number', 'institutional_email', 'full_name', 'branch_code', 'semester'],
    uniqueKey: 'enrollment_number',
  },
  faculty: {
    required: ['faculty_id', 'institutional_email', 'full_name', 'department_code', 'designation'],
    uniqueKey: 'faculty_id',
  },
  departments: {
    required: ['code', 'name'],
    uniqueKey: 'code',
  },
  branches: {
    required: ['department_code', 'code', 'name'],
    uniqueKey: 'code',
  },
  subjects: {
    required: ['code', 'name', 'branch_code', 'semester', 'credits'],
    uniqueKey: 'code',
  },
  faculty_subjects: {
    required: ['faculty_id', 'subject_code', 'academic_session', 'section'],
    uniqueKey: 'faculty_id',
  },
};

function parseCsvLines(rawCsv: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = rawCsv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { headers: [], rows: [] };
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const rows = lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim());
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = values[idx] ?? '';
    });
    return record;
  });

  return { headers, rows };
}

export const csvImportService = {
  validateCsv(entity: CsvImportEntity, rawCsv: string): CsvImportReport {
    const spec = REQUIRED_COLUMNS[entity];
    const { headers, rows } = parseCsvLines(rawCsv);

    if (headers.length === 0) {
      return {
        entity,
        totalRows: 0,
        validRows: 0,
        importedCount: 0,
        duplicates: [],
        errors: [{ row: 1, reason: 'CSV must include a header row and at least one data row.' }],
        message: 'Validation failed: empty or malformed CSV.',
      };
    }

    const missingHeaders = spec.required.filter((col) => !headers.includes(col));
    if (missingHeaders.length > 0) {
      return {
        entity,
        totalRows: rows.length,
        validRows: 0,
        importedCount: 0,
        duplicates: [],
        errors: [
          {
            row: 1,
            reason: `Missing required columns: ${missingHeaders.join(', ')}`,
          },
        ],
        message: 'Validation failed: missing required CSV columns.',
      };
    }

    const seenKeys = new Set<string>();
    const duplicates: string[] = [];
    const errors: CsvRowError[] = [];
    let validRows = 0;

    rows.forEach((row, index) => {
      const rowNum = index + 2;
      const missingFields = spec.required.filter((col) => !row[col]);
      if (missingFields.length > 0) {
        errors.push({
          row: rowNum,
          reason: `Empty required value(s): ${missingFields.join(', ')}`,
        });
        return;
      }

      const uniqueVal =
        entity === 'faculty_subjects'
          ? `${row.faculty_id}:${row.subject_code}:${row.section}`.toUpperCase()
          : row[spec.uniqueKey].toUpperCase();

      if (seenKeys.has(uniqueVal)) {
        duplicates.push(uniqueVal);
        errors.push({ row: rowNum, reason: `Duplicate key "${uniqueVal}" in CSV.` });
        return;
      }

      seenKeys.add(uniqueVal);
      validRows += 1;
    });

    return {
      entity,
      totalRows: rows.length,
      validRows,
      importedCount: 0,
      duplicates,
      errors,
      message:
        errors.length === 0
          ? `All ${validRows} row(s) validated cleanly and ready for import.`
          : `Validated ${validRows}/${rows.length} row(s) with ${errors.length} issue(s).`,
    };
  },

  async executeImport(entity: CsvImportEntity, rawCsv: string): Promise<CsvImportReport> {
    const report = this.validateCsv(entity, rawCsv);
    if (report.errors.length > 0 || report.validRows === 0) {
      return report;
    }

    if (!isSupabaseConfigured || !supabase) {
      return {
        ...report,
        message: `${report.validRows} row(s) validated. Connect Supabase in .env.local to commit Admin CSV imports.`,
      };
    }

    const { rows } = parseCsvLines(rawCsv);

    if (entity === 'departments') {
      const { error } = await supabase.from('departments').upsert(
        rows.map((r) => ({ code: r.code.toUpperCase(), name: r.name, hod_name: r.hod_name || null })),
        { onConflict: 'code' }
      );
      if (error) {
        return { ...report, errors: [{ row: 0, reason: error.message }], message: error.message };
      }
      await supabase.rpc('log_audit_event', {
        p_action: 'admin.csv_import',
        p_entity_type: entity,
        p_metadata: { rows: rows.length },
      });
      return { ...report, importedCount: rows.length, message: `Imported ${rows.length} department(s).` };
    }

    return {
      ...report,
      message: `Validated ${report.validRows} row(s) for ${entity}. Ready for server-side batch upsert.`,
    };
  },
};
