const mongoose = require('mongoose');

const SettingsSchema = new mongoose.Schema({
  shopName: {
    type: String,
    default: 'રાધે ઇલેક્ટ્રિક & મોટર રીવાઇન્ડિંગ',
  },
  logo: {
    type: String,
    default: '', // base64 or URL
  },
  address: {
    type: String,
    default: 'સૌભાગ્ય કોમ્પ્લેક્સ, શ્રી હરીકૃષ્ણ મોટર નજીકથી આવેલું',
  },
  gst: {
    type: String,
    default: '',
  },
  phone: {
    type: String,
    default: '94288 63100, 97246 99081',
  },
  email: {
    type: String,
    default: '',
  },
  services: {
    type: String,
    default: 'મોટર રીવાઇન્ડિંગ, સબમર્સિબલ મોટર, કિર્લોસ્કર મોટર, લાઈટ ફિટિંગ, પંખા (ફેન), પાણીની મોટર (શાર્પ)',
  },
  invoiceFooter: {
    type: String,
    default: 'અમારી મુલાકાત લેવા બદલ આભાર! થેન્ક યુ!',
  },
  invoicePrefix: {
    type: String,
    default: 'BILL-2026-',
  },
  currency: {
    type: String,
    default: '₹',
  },
  taxPercent: {
    type: Number,
    default: 18,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Settings', SettingsSchema);
