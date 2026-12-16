// Checkout guest-form helpers. The rules themselves live in @luxe/shared/address (also used by the API).
import { INDIAN_STATES, digits, tenDigitPhone, isIndia, isIndianMobile, isIndianPin } from "@luxe/shared/address";

export { INDIAN_STATES, digits, tenDigitPhone };

export const EMPTY_DETAILS = {
  fullName: '', email: '', phone: '', addressLine1: '', addressLine2: '', city: '', state: '', postalCode: '', country: 'India',
};

// returns { field: message } — empty object when everything is fine
export function validateDetails(d, { needEmail = true } = {}) {
  const e = {};
  const india = isIndia(d.country);
  if (String(d.fullName || '').trim().length < 2) e.fullName = 'Please enter the name of the person receiving the order.';
  if (needEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(d.email || '').trim())) e.email = 'Enter a valid email — we send the order confirmation here.';
  if (india ? !isIndianMobile(d.phone) : digits(d.phone).length < 8) e.phone = india ? 'Enter a 10-digit mobile number, e.g. 98765 43210.' : 'Enter a valid phone number.';
  if (String(d.addressLine1 || '').trim().length < 3) e.addressLine1 = 'Please enter the house / flat number and street.';
  if (String(d.city || '').trim().length < 2) e.city = 'Please enter the city.';
  if (String(d.state || '').trim().length < 2) e.state = 'Please choose the state.';
  if (india ? !isIndianPin(d.postalCode) : String(d.postalCode || '').trim().length < 3) e.postalCode = india ? 'PIN code must be 6 digits.' : 'Please enter the postal code.';
  return e;
}

// the address payload the API expects
export const toAddressPayload = (d, isDefault = false) => {
  const india = isIndia(d.country);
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
