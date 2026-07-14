const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const Admin = require('../models/Admin');
const Settings = require('../models/Settings');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Customer = require('../models/Customer');

const defaultCategories = [
  'Switch', 'Socket', 'Plug', 'Wire', 'MCB', 'Tube Light', 
  'LED Bulb', 'Fan', 'Motor', 'Pump', 'Capacitor', 'Holder', 
  'PVC Pipe', 'Electrical Tape', 'Extension Board', 'Repair Parts', 'Accessories'
];

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/radhe_electics');
    console.log('MongoDB connected for seeding...');

    // 1. Seed Admin
    const adminCount = await Admin.countDocuments();
    if (adminCount === 0) {
      await Admin.create({
        username: 'admin',
        password: 'admin123', // Will be hashed automatically by Schema pre('save')
        name: 'રાધે ઇલેક્ટ્રિક એડમિન'
      });
      console.log('Default Admin seeded (username: admin, password: admin123)');
    } else {
      console.log('Admin already exists.');
    }

    // 2. Seed Settings
    const settingsCount = await Settings.countDocuments();
    if (settingsCount === 0) {
      await Settings.create({});
      console.log('Default Settings seeded.');
    } else {
      console.log('Settings already exist.');
    }

    // 3. Seed Categories
    for (const catName of defaultCategories) {
      const exists = await Category.findOne({ name: catName });
      if (!exists) {
        await Category.create({ name: catName });
      }
    }
    console.log('Default categories seeded.');

    // 4. Seed a Sample Customer if none exist
    const custCount = await Customer.countDocuments();
    if (custCount === 0) {
      await Customer.create({
        name: 'પટેલ રમેશભાઈ',
        phone: '9876543210',
        address: 'મોતીબાગ સોસાયટી, જુનાગઢ',
        email: 'ramesh@example.com',
        notes: 'નિયમિત ગ્રાહક'
      });
      console.log('Sample Customer seeded.');
    }

    // 5. Seed a Sample Product if none exist
    const prodCount = await Product.countDocuments();
    if (prodCount === 0) {
      await Product.create({
        name: 'કિર્લોસ્કર 1HP મોટર',
        category: 'Motor',
        brand: 'Kirloskar',
        sku: 'KIR-1HP-01',
        sellingPrice: 8500,
        purchasePrice: 7200,
        gstPercent: 18,
        currentStock: 10,
        minStock: 2,
        supplierName: 'શ્રીજી ડિસ્ટ્રિબ્યુટર્સ',
        location: 'રેક A-3'
      });
      await Product.create({
        name: 'એન્કર સ્વિચ 6A',
        category: 'Switch',
        brand: 'Anchor',
        sku: 'ANC-SW-06',
        sellingPrice: 25,
        purchasePrice: 18,
        gstPercent: 18,
        currentStock: 120,
        minStock: 20,
        supplierName: 'શાહ ઇલેક્ટ્રિકલ્સ',
        location: 'બોક્સ B-1'
      });
      console.log('Sample Products seeded.');
    }

    console.log('Database seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

seedDB();
