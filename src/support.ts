/** WEEV company + helpline details shown in Account, Login and Report sheets.
 *  PLACEHOLDERS until the owner supplies the real ones. */
export const SUPPORT = {
  company: 'WEEV Sdn. Bhd.',
  ssm: '202601000000 (1234567-X)',
  address: 'Kuala Lumpur, Malaysia',
  whatsapp: '60120000000', // digits only, for wa.me
  whatsappLabel: '+60 12-000 0000',
  email: 'help@weev.my',
  hours: 'Mon–Sat, 9am–9pm',
};
export const waLink = (text = '') => `https://wa.me/${SUPPORT.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}`;
