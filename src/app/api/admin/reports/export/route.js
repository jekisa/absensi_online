import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Absensi from '@/models/Absensi';
import User from '@/models/User';
import { getSessionUser } from '@/lib/auth';
import ExcelJS from 'exceljs';

export const dynamic = 'force-dynamic';

const TIME_ZONE = 'Asia/Jakarta';
const HEADER_COLOR = 'FF1F4E78';
const BORDER_COLOR = 'FFB7B7B7';
const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const dateLabelFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const periodLabelFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'UTC',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

const timeFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const thinBorder = {
  top: { style: 'thin', color: { argb: BORDER_COLOR } },
  left: { style: 'thin', color: { argb: BORDER_COLOR } },
  bottom: { style: 'thin', color: { argb: BORDER_COLOR } },
  right: { style: 'thin', color: { argb: BORDER_COLOR } },
};

function dateKey(value) {
  return dateKeyFormatter.format(new Date(value));
}

function dateFromKey(key) {
  return new Date(`${key}T00:00:00.000Z`);
}

function jakartaBoundary(key, endOfDay = false) {
  return new Date(`${key}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}+07:00`);
}

function lastDayKey(year, month) {
  const value = new Date(Date.UTC(Number(year), Number(month), 0));
  return value.toISOString().slice(0, 10);
}

function enumerateDateKeys(startKey, endKey) {
  const dates = [];
  const cursor = dateFromKey(startKey);
  const end = dateFromKey(endKey);

  while (cursor <= end) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return dates;
}

function formatTime(value) {
  return value ? timeFormatter.format(new Date(value)).replace('.', ':') : '-';
}

function styleHeaderRow(row) {
  row.height = 25;
  row.eachCell((cell) => {
    cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_COLOR } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = thinBorder;
  });
}

function styleDataRow(row, leftAlignedColumns = []) {
  row.eachCell({ includeEmpty: true }, (cell, columnNumber) => {
    cell.font = { name: 'Arial', size: 10 };
    cell.alignment = {
      horizontal: leftAlignedColumns.includes(columnNumber) ? 'left' : 'center',
      vertical: 'middle',
      wrapText: true,
    };
    cell.border = thinBorder;
  });
}

function setSheetHeading(worksheet, title, subtitle) {
  worksheet.getCell('A1').value = title;
  worksheet.getCell('A1').font = {
    name: 'Arial',
    size: 14,
    bold: true,
    color: { argb: HEADER_COLOR },
  };
  worksheet.getCell('A2').value = subtitle;
  worksheet.getCell('A2').font = {
    name: 'Arial',
    size: 10,
    color: { argb: 'FF595959' },
  };
}

function createUniqueSheetName(name, usedNames) {
  const sanitized = (name || 'Karyawan').replace(/[\\/*?:\[\]]/g, ' ').trim() || 'Karyawan';
  const base = sanitized.slice(0, 31);
  let candidate = base;
  let suffix = 2;

  while (usedNames.has(candidate.toLowerCase())) {
    const suffixText = ` (${suffix})`;
    candidate = `${base.slice(0, 31 - suffixText.length)}${suffixText}`;
    suffix += 1;
  }

  usedNames.add(candidate.toLowerCase());
  return candidate;
}

function statusStyle(status) {
  switch (status) {
    case 'HADIR':
      return { fill: 'FFE2F0D9', color: 'FF2E7D32' };
    case 'IZIN':
      return { fill: 'FFDDEBF7', color: 'FF1F4E78' };
    case 'SAKIT':
      return { fill: 'FFFFF2CC', color: 'FF7F6000' };
    case 'LIBUR':
      return { fill: 'FFE7E6E6', color: 'FF666666' };
    default:
      return { fill: 'FFFCE4E4', color: 'FFC62828' };
  }
}

async function readImage(source) {
  if (!source) return null;

  if (source.startsWith('data:image')) {
    const [metadata, base64Data] = source.split(',');
    return {
      buffer: Buffer.from(base64Data, 'base64'),
      extension: metadata.includes('png') ? 'png' : 'jpeg',
    };
  }

  if (source.startsWith('http')) {
    const response = await fetch(source);
    if (!response.ok) throw new Error(`Image request failed with ${response.status}`);
    const contentType = response.headers.get('content-type') || '';
    return {
      buffer: Buffer.from(await response.arrayBuffer()),
      extension: contentType.includes('png') ? 'png' : 'jpeg',
    };
  }

  return null;
}

async function addPhoto(workbook, worksheet, source, column, rowIndex) {
  const image = await readImage(source);
  if (!image) return false;

  const imageId = workbook.addImage(image);
  worksheet.addImage(imageId, {
    tl: { col: column, row: rowIndex - 1 },
    ext: { width: 120, height: 90 },
    editAs: 'oneCell',
  });
  return true;
}

function createSummarySheet(workbook, users, recordsByUser, dateKeys, startKey, endKey) {
  const worksheet = workbook.addWorksheet('Ringkasan');
  worksheet.columns = [
    { width: 5 },
    { width: 28 },
    { width: 22 },
    { width: 14 },
    { width: 10 },
    { width: 14 },
  ];
  worksheet.views = [{ state: 'frozen', ySplit: 4, topLeftCell: 'A5' }];

  setSheetHeading(
    worksheet,
    'Laporan Kehadiran Karyawan',
    `Periode: ${periodLabelFormatter.format(dateFromKey(startKey))} — ${periodLabelFormatter.format(dateFromKey(endKey))}`
  );

  worksheet.getRow(4).values = ['No', 'ID', 'Nama', 'Hari Kerja', 'Hadir', 'Tidak Hadir'];
  styleHeaderRow(worksheet.getRow(4));

  const workdayKeys = new Set(
    dateKeys.filter((key) => {
      const day = dateFromKey(key).getUTCDay();
      return day !== 0 && day !== 6;
    })
  );

  users.forEach((user, index) => {
    const rowNumber = index + 5;
    const records = recordsByUser.get(String(user._id)) || [];
    const presentDays = new Set(
      records
        .filter((item) => item.checkInTime || item.status === 'HADIR')
        .map((item) => dateKey(item.tanggal))
        .filter((key) => workdayKeys.has(key))
    );

    const row = worksheet.getRow(rowNumber);
    row.values = [
      index + 1,
      user.email || '-',
      user.name || 'Karyawan',
      workdayKeys.size,
      presentDays.size,
      { formula: `D${rowNumber}-E${rowNumber}` },
    ];
    styleDataRow(row, [2, 3]);
    row.getCell(6).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCE4E4' } };
  });

  return worksheet;
}

function createEmployeeSheet(workbook, user, records, dateKeys, usedNames) {
  const worksheet = workbook.addWorksheet(createUniqueSheetName(user.name, usedNames));
  worksheet.columns = [
    { width: 14 },
    { width: 12 },
    { width: 14 },
    { width: 14 },
    { width: 18 },
  ];
  worksheet.views = [{ state: 'frozen', ySplit: 4, topLeftCell: 'A5' }];

  setSheetHeading(
    worksheet,
    `Detail Kehadiran — ${user.name || 'Karyawan'}`,
    user.email || '-'
  );

  worksheet.getRow(4).values = ['Tanggal', 'Hari', 'Jam Masuk', 'Jam Keluar', 'Status'];
  styleHeaderRow(worksheet.getRow(4));

  const recordsByDate = new Map();
  records.forEach((item) => {
    const key = dateKey(item.tanggal);
    if (!recordsByDate.has(key)) recordsByDate.set(key, item);
  });

  dateKeys.forEach((key, index) => {
    const date = dateFromKey(key);
    const record = recordsByDate.get(key);
    const dayNumber = date.getUTCDay();
    const isWeekend = dayNumber === 0 || dayNumber === 6;
    const status = record?.status || (record?.checkInTime ? 'HADIR' : isWeekend ? 'LIBUR' : 'TIDAK HADIR');
    const row = worksheet.getRow(index + 5);

    row.values = [
      date,
      DAY_NAMES[dayNumber],
      formatTime(record?.checkInTime),
      formatTime(record?.checkOutTime),
      status,
    ];
    row.getCell(1).numFmt = 'dd mmm yyyy';
    styleDataRow(row);

    const style = statusStyle(status);
    row.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.fill } };
    row.getCell(5).font = { name: 'Arial', size: 10, bold: true, color: { argb: style.color } };
  });

  return worksheet;
}

export async function GET(request) {
  try {
    const session = await getSessionUser(request);
    if (!session) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }
    if (session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access denied. Admin only.' }, { status: 403 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const month = searchParams.get('month');
    const year = searchParams.get('year');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const query = {};
    let periodStartKey;
    let periodEndKey;

    if (userId) query.userId = userId;

    if (startDate && endDate) {
      periodStartKey = startDate;
      periodEndKey = endDate;
      query.tanggal = {
        $gte: jakartaBoundary(periodStartKey),
        $lte: jakartaBoundary(periodEndKey, true),
      };
    } else if (month && year) {
      periodStartKey = `${year}-${String(month).padStart(2, '0')}-01`;
      periodEndKey = lastDayKey(year, month);
      query.tanggal = {
        $gte: jakartaBoundary(periodStartKey),
        $lte: jakartaBoundary(periodEndKey, true),
      };
    }

    const absensiData = await Absensi.find(query)
      .populate('userId', 'name email')
      .sort({ tanggal: 1 });

    if (absensiData.length === 0) {
      return NextResponse.json(
        { error: 'No data found for the selected period' },
        { status: 404 }
      );
    }

    if (!periodStartKey || !periodEndKey) {
      periodStartKey = dateKey(absensiData[0].tanggal);
      periodEndKey = dateKey(absensiData[absensiData.length - 1].tanggal);
    }

    const userQuery = userId
      ? { _id: userId, role: 'USER' }
      : { role: 'USER', isActive: true };
    const users = await User.find(userQuery).select('name email').sort({ name: 1 });
    const recordsByUser = new Map(users.map((user) => [String(user._id), []]));

    absensiData.forEach((item) => {
      const populatedUserId = item.userId?._id ? String(item.userId._id) : null;
      if (populatedUserId && recordsByUser.has(populatedUserId)) {
        recordsByUser.get(populatedUserId).push(item);
      }
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'DEA Trans Solusindo';
    workbook.created = new Date();
    workbook.modified = new Date();
    workbook.calcProperties.fullCalcOnLoad = true;

    const worksheet = workbook.addWorksheet('Laporan Absensi');
    worksheet.columns = [
      { header: 'No', key: 'no', width: 5 },
      { header: 'Tanggal', key: 'tanggal', width: 15 },
      { header: 'Nama', key: 'nama', width: 20 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Check In', key: 'checkIn', width: 12 },
      { header: 'Foto Check In', key: 'checkInPhoto', width: 25 },
      { header: 'Lokasi Check In', key: 'checkInLocation', width: 35 },
      { header: 'Check Out', key: 'checkOut', width: 12 },
      { header: 'Foto Check Out', key: 'checkOutPhoto', width: 25 },
      { header: 'Lokasi Check Out', key: 'checkOutLocation', width: 35 },
      { header: 'Durasi Kerja', key: 'durasi', width: 15 },
      { header: 'Status', key: 'status', width: 10 },
      { header: 'Laporan Harian', key: 'laporan', width: 40 },
    ];
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4169FF' },
    };
    worksheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
    worksheet.getRow(1).height = 25;

    for (let index = 0; index < absensiData.length; index += 1) {
      const item = absensiData[index];
      const rowIndex = index + 2;
      const row = worksheet.getRow(rowIndex);
      row.height = 90;
      row.getCell(1).value = index + 1;
      row.getCell(2).value = dateLabelFormatter.format(new Date(item.tanggal));
      row.getCell(3).value = item.userId?.name || 'N/A';
      row.getCell(4).value = item.userId?.email || 'N/A';
      row.getCell(5).value = formatTime(item.checkInTime);
      row.getCell(7).value = item.checkInAddress || '-';
      row.getCell(8).value = formatTime(item.checkOutTime);
      row.getCell(10).value = item.checkOutAddress || '-';
      row.getCell(11).value = item.workDuration
        ? `${Math.floor(item.workDuration / 60)}j ${item.workDuration % 60}m`
        : '-';
      row.getCell(12).value = item.status || 'HADIR';
      row.getCell(13).value = item.dailyReport || '-';

      for (let column = 1; column <= 13; column += 1) {
        row.getCell(column).alignment = {
          vertical: 'middle',
          horizontal: 'center',
          wrapText: true,
        };
        row.getCell(column).border = thinBorder;
      }

      try {
        if (!(await addPhoto(workbook, worksheet, item.checkInPhoto, 5, rowIndex))) {
          row.getCell(6).value = '-';
        }
      } catch (error) {
        console.error('Error adding check-in image:', error);
        row.getCell(6).value = 'Error loading image';
      }

      try {
        if (!(await addPhoto(workbook, worksheet, item.checkOutPhoto, 8, rowIndex))) {
          row.getCell(9).value = '-';
        }
      } catch (error) {
        console.error('Error adding check-out image:', error);
        row.getCell(9).value = 'Error loading image';
      }
    }

    const dateKeys = enumerateDateKeys(periodStartKey, periodEndKey);
    createSummarySheet(workbook, users, recordsByUser, dateKeys, periodStartKey, periodEndKey);

    const usedNames = new Set(['laporan absensi', 'ringkasan']);
    users.forEach((user) => {
      createEmployeeSheet(
        workbook,
        user,
        recordsByUser.get(String(user._id)) || [],
        dateKeys,
        usedNames
      );
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `Laporan_Kehadiran_${periodStartKey}_${periodEndKey}.xlsx`;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json(
      { error: `Failed to export data: ${error.message}` },
      { status: 500 }
    );
  }
}
