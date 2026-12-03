// Shared address rules (checkout guest form). Mirrors server/src/validators/addressValidator.js.
export const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

export const digits = (v) => String(v || '').replace(/\D/g, '');
// accepts 98765 43210, +91 98765 43210, 098765 43210
export const tenDigitPhone = (v) => {
  const d = digits(v);
  if (d.length === 12 && d.startsWith('91')) return d.slice(2);
  if (d.length === 11 && d.startsWith('0')) return d.slice(1);
  return d;
};

export const EMPTY_DETAILS = {
  fullName: '', email: '', phone: '', addressLine1: '', addressLine2: '', city: '', state: '', postalCode: '', country: 'India',
};

// returns { field: message } — empty object when everything is fine
export function validateDetails(d, { needEmail = true } = {}) {
  const e = {};
  const india = String(d.country || '').trim().toLowerCase() === 'india';
  if (String(d.fullName || '').trim().length < 2) e.fullName = 'Please enter the name of the person receiving the order.';
  if (needEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(d.email || '').trim())) e.email = 'Enter a valid email — we send the order confirmation here.';
  if (india ? !/^[6-9]\d{9}$/.test(tenDigitPhone(d.phone)) : digits(d.phone).length < 8) e.phone = india ? 'Enter a 10-digit mobile number, e.g. 98765 43210.' : 'Enter a valid phone number.';
  if (String(d.addressLine1 || '').trim().length < 3) e.addressLine1 = 'Please enter the house / flat number and street.';
  if (String(d.city || '').trim().length < 2) e.city = 'Please enter the city.';
  if (String(d.state || '').trim().length < 2) e.state = 'Please choose the state.';
  if (india ? !/^[1-9]\d{5}$/.test(String(d.postalCode || '').trim()) : String(d.postalCode || '').trim().length < 3) e.postalCode = india ? 'PIN code must be 6 digits.' : 'Please enter the postal code.';
  return e;
}

// the address payload the API expects
export const toAddressPayload = (d, isDefault = false) => {
  const india = String(d.country || '').trim().toLowerCase() === 'india';
  return {
    fullName: d.fullName.trim(),
    phone: india ? tenDigitPhone(d.phone) : String(d.phone).trim(),
    addressLine1: d.addressLine1.trim(),
    addressLine2: d.addressLine2?.trim() || null,
    city: d.city.trim(),
    state: d.state.trim(),
    postalCode: String(d.postalCode).trim(),
    country: (d.country || 'India').trim(),
    isDefault,
  };
};
