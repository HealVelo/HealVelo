export function validateRequired(value, label = 'Kolom ini') {
  const str = value === null || value === undefined ? '' : String(value).trim();
  return str ? '' : `${label} wajib diisi.`;
}

export function validateName(value) {
  const str = (value || '').trim();
  if (!str) return 'Nama lengkap wajib diisi.';
  if (str.length < 3) return 'Nama lengkap minimal 3 karakter.';
  if (str.length > 100) return 'Nama lengkap maksimal 100 karakter.';
  if (!/^[a-zA-Z\s.,'-]+$/.test(str)) {
    return 'Nama hanya boleh berisi huruf dan tanda baca gelar.';
  }
  return '';
}

export function validateEmail(value, label = 'Email') {
  const str = (value || '').trim();
  if (!str) return `${label} wajib diisi.`;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(str)) {
    return `Format ${label.toLowerCase()} tidak valid.`;
  }
  return '';
}

export function validateIdentifier(value, label = 'NIM/NIP') {
  const str = (value || '').trim();
  if (!str) return `${label} wajib diisi.`;
  if (str.length < 5) return `${label} minimal 5 karakter.`;
  if (str.length > 30) return `${label} maksimal 30 karakter.`;
  if (!/^[0-9a-zA-Z/-]+$/.test(str)) {
    return `Format ${label} hanya boleh berisi huruf, angka, /, atau -.`;
  }
  return '';
}

export function validatePhone(value) {
  const str = (value || '').trim();
  if (!str) return '';
  if (!/^[0-9+\-\s()]{8,30}$/.test(str)) {
    return 'Format nomor WhatsApp tidak valid (8–30 karakter).';
  }
  return '';
}

export function validatePassword(value, label = 'Kata sandi') {
  const str = value || '';
  if (!str) return `${label} wajib diisi.`;
  if (str.length < 8) return `${label} minimal 8 karakter.`;
  if (!/[A-Z]/.test(str) || !/[a-z]/.test(str) || !/[0-9]/.test(str)) {
    return `${label} wajib memuat huruf besar, huruf kecil, dan angka.`;
  }
  return '';
}

export function validatePasswordConfirm(password, confirm) {
  const str = confirm || '';
  if (!str) return 'Konfirmasi kata sandi wajib diisi.';
  if (str !== (password || '')) return 'Konfirmasi kata sandi tidak cocok.';
  return '';
}

export function validateAge(value) {
  if (value === '' || value === null || value === undefined) {
    return 'Umur pasien wajib diisi.';
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0 || num > 120) {
    return 'Umur harus berupa angka bulat antara 0 sampai 120.';
  }
  return '';
}

export function validateEnrollmentYear(value) {
  const str = value === null || value === undefined ? '' : String(value).trim();
  if (!str) return '';
  const num = Number(str);
  const maxYear = new Date().getFullYear();
  if (!Number.isInteger(num) || num < 2000 || num > maxYear) {
    return `Tahun angkatan harus antara 2000 dan ${maxYear}.`;
  }
  return '';
}

export function validateMinLength(value, min, label = 'Isian ini') {
  const str = (value || '').trim();
  if (!str) return `${label} wajib diisi.`;
  if (str.length < min) return `${label} minimal ${min} karakter.`;
  return '';
}

export function validateFile(file, { maxMb = 2, acceptMimes = [], label = 'Berkas' } = {}) {
  if (!file) return '';
  if (acceptMimes.length > 0 && file.type && !acceptMimes.includes(file.type)) {
    return `Format berkas ${label.toLowerCase()} tidak didukung.`;
  }
  if (file.size > maxMb * 1024 * 1024) {
    return `Ukuran berkas ${label.toLowerCase()} maksimal ${maxMb} MB.`;
  }
  return '';
}
