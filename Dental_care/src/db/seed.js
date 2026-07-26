const bcrypt = require('bcryptjs');
const db = require('./database');

const userCount = db.prepare('SELECT COUNT(*) c FROM users').get().c;

if (userCount === 0) {
  console.log('Seeding database...');

  const insertUser = db.prepare(
    `INSERT INTO users (name, email, phone, password_hash, role) VALUES (?,?,?,?,?)`
  );

  const doctorId = insertUser.run(
    'Dr. Farzana Ahmed',
    'doctor@dentalcare.test',
    '+8801700000000',
    bcrypt.hashSync('doctor123', 10),
    'doctor'
  ).lastInsertRowid;

  const patientId = insertUser.run(
    'Rifath Hasan',
    'patient@dentalcare.test',
    '+8801800000000',
    bcrypt.hashSync('patient123', 10),
    'patient'
  ).lastInsertRowid;

  db.prepare(
    `INSERT INTO doctor_profiles (user_id, specialty_en, specialty_bn, bio_en, bio_bn, experience_years, qualifications, chamber_days, chamber_time)
     VALUES (?,?,?,?,?,?,?,?,?)`
  ).run(
    doctorId,
    'General, Cosmetic & Restorative Dentistry',
    'জেনারেল, কসমেটিক ও রিস্টোরেটিভ ডেন্টিস্ট্রি',
    'Dr. Farzana Ahmed has over 10 years of experience treating patients of all ages with a gentle, modern approach to dental care.',
    'ডা. ফারজানা আহমেদ ১০ বছরের বেশি অভিজ্ঞতা নিয়ে সব বয়সের রোগীদের আধুনিক ও যত্নশীল পদ্ধতিতে চিকিৎসা দিয়ে থাকেন।',
    10,
    'BDS, MCPS (Dental), FCPS (Oral & Maxillofacial Surgery)',
    'Sat - Thu',
    '10:00 AM - 8:00 PM'
  );

  const services = [
    {
      name_en: 'Dental Check-up & Scaling', name_bn: 'ডেন্টাল চেকআপ ও স্কেলিং',
      short_en: 'Routine exam and professional cleaning', short_bn: 'রুটিন পরীক্ষা ও পেশাদার পরিষ্কার',
      detail_en: 'A full mouth examination followed by ultrasonic scaling to remove plaque and tartar buildup, keeping your teeth and gums healthy.',
      detail_bn: 'পুরো মুখ পরীক্ষা করে আল্ট্রাসনিক স্কেলিং এর মাধ্যমে দাঁতের প্লাক ও টার্টার পরিষ্কার করা হয়, যা দাঁত ও মাড়ি সুস্থ রাখে।',
      treats_en: 'Plaque build-up, bad breath, early gum disease', treats_bn: 'প্লাক জমা, মুখের দুর্গন্ধ, প্রাথমিক মাড়ির রোগ',
      price: 800, duration_minutes: 30, icon: 'checkup'
    },
    {
      name_en: 'Tooth Filling', name_bn: 'দাঁত ফিলিং',
      short_en: 'Cavity repair with tooth-colored filling', short_bn: 'দাঁতের রঙের ফিলিং দিয়ে ক্যাভিটি মেরামত',
      detail_en: 'Decayed tooth structure is cleaned and filled with a durable, tooth-colored composite material to restore shape and function.',
      detail_bn: 'ক্ষয়প্রাপ্ত দাঁতের অংশ পরিষ্কার করে টেকসই, দাঁতের রঙের কম্পোজিট উপাদান দিয়ে পূরণ করা হয়, যা দাঁতের আকৃতি ও কার্যক্ষমতা ফিরিয়ে আনে।',
      treats_en: 'Cavities, tooth decay, minor tooth damage', treats_bn: 'ক্যাভিটি, দাঁতের ক্ষয়, ছোট দাঁতের ক্ষতি',
      price: 1500, duration_minutes: 45, icon: 'filling'
    },
    {
      name_en: 'Root Canal Treatment (RCT)', name_bn: 'রুট ক্যানেল ট্রিটমেন্ট (আরসিটি)',
      short_en: 'Save an infected tooth from extraction', short_bn: 'সংক্রমিত দাঁত তোলা থেকে রক্ষা করুন',
      detail_en: 'Infected or inflamed pulp inside the tooth is removed, the canal is cleaned and sealed, relieving pain and saving the natural tooth.',
      detail_bn: 'দাঁতের ভেতরের সংক্রমিত বা প্রদাহযুক্ত পাল্প অপসারণ করে ক্যানেল পরিষ্কার ও সিল করা হয়, যা ব্যথা কমায় এবং প্রাকৃতিক দাঁত রক্ষা করে।',
      treats_en: 'Severe toothache, infected nerve, deep decay reaching the pulp', treats_bn: 'তীব্র দাঁত ব্যথা, সংক্রমিত নার্ভ, পাল্প পর্যন্ত পৌঁছানো গভীর ক্ষয়',
      price: 6000, duration_minutes: 60, icon: 'rootcanal'
    },
    {
      name_en: 'Tooth Extraction', name_bn: 'দাঁত তোলা',
      short_en: 'Safe removal of damaged or impacted teeth', short_bn: 'ক্ষতিগ্রস্ত বা আটকে থাকা দাঁতের নিরাপদ অপসারণ',
      detail_en: 'A tooth that is too damaged, decayed, or impacted (including wisdom teeth) is removed safely under local anaesthesia.',
      detail_bn: 'অতিরিক্ত ক্ষতিগ্রস্ত, ক্ষয়প্রাপ্ত বা আটকে থাকা দাঁত (আক্কেল দাঁত সহ) লোকাল অ্যানেস্থেসিয়ার মাধ্যমে নিরাপদে অপসারণ করা হয়।',
      treats_en: 'Severely broken teeth, impacted wisdom teeth, overcrowding', treats_bn: 'মারাত্মকভাবে ভাঙা দাঁত, আটকে থাকা আক্কেল দাঁত, ভিড়যুক্ত দাঁত',
      price: 1200, duration_minutes: 30, icon: 'extraction'
    },
    {
      name_en: 'Crown & Bridge', name_bn: 'ক্রাউন ও ব্রিজ',
      short_en: 'Restore broken teeth or replace missing ones', short_bn: 'ভাঙা দাঁত পুনরুদ্ধার বা হারানো দাঁত প্রতিস্থাপন',
      detail_en: 'A custom-made crown covers a weak or broken tooth, or a bridge fills the gap left by a missing tooth using neighbouring teeth as support.',
      detail_bn: 'দুর্বল বা ভাঙা দাঁতের উপর কাস্টম তৈরি ক্রাউন বসানো হয়, অথবা পাশের দাঁতের সাহায্যে ব্রিজ দিয়ে হারানো দাঁতের ফাঁকা জায়গা পূরণ করা হয়।',
      treats_en: 'Broken or weak teeth, missing single tooth, badly worn teeth', treats_bn: 'ভাঙা বা দুর্বল দাঁত, একটি দাঁত হারানো, অতিরিক্ত ক্ষয়প্রাপ্ত দাঁত',
      price: 8000, duration_minutes: 60, icon: 'crown'
    },
    {
      name_en: 'Teeth Whitening', name_bn: 'দাঁত সাদা করা (হোয়াইটেনিং)',
      short_en: 'Brighten stained or discoloured teeth', short_bn: 'দাগযুক্ত বা বিবর্ণ দাঁত উজ্জ্বল করুন',
      detail_en: 'A professional bleaching treatment safely lightens tooth colour, removing stains caused by tea, coffee, smoking, or ageing.',
      detail_bn: 'পেশাদার ব্লিচিং চিকিৎসা নিরাপদে দাঁতের রঙ উজ্জ্বল করে, চা, কফি, ধূমপান বা বয়সজনিত দাগ দূর করে।',
      treats_en: 'Yellow or stained teeth, cosmetic discolouration', treats_bn: 'হলুদ বা দাগযুক্ত দাঁত, প্রসাধনী বিবর্ণতা',
      price: 5000, duration_minutes: 45, icon: 'whitening'
    },
    {
      name_en: 'Braces & Orthodontics', name_bn: 'ব্রেসেস ও অর্থোডন্টিক্স',
      short_en: 'Straighten crooked or misaligned teeth', short_bn: 'বাঁকা বা অসামঞ্জস্যপূর্ণ দাঁত সোজা করুন',
      detail_en: 'Fixed or clear braces gradually move teeth into correct alignment, improving both appearance and bite function over time.',
      detail_bn: 'ফিক্সড বা ক্লিয়ার ব্রেসেস ধীরে ধীরে দাঁতকে সঠিক অবস্থানে নিয়ে আসে, যা চেহারা ও কামড়ানোর কার্যক্ষমতা উভয়ই উন্নত করে।',
      treats_en: 'Crooked teeth, gaps, overbite, underbite, crowded teeth', treats_bn: 'বাঁকা দাঁত, ফাঁকা দাঁত, ওভারবাইট, আন্ডারবাইট, ভিড়যুক্ত দাঁত',
      price: 35000, duration_minutes: 60, icon: 'braces'
    },
    {
      name_en: 'Dental Implants', name_bn: 'ডেন্টাল ইমপ্ল্যান্ট',
      short_en: 'Permanent replacement for missing teeth', short_bn: 'হারানো দাঁতের স্থায়ী প্রতিস্থাপন',
      detail_en: 'A titanium post is placed into the jawbone to permanently anchor a replacement tooth, functioning and looking like a natural tooth.',
      detail_bn: 'চোয়ালের হাড়ে একটি টাইটানিয়াম পোস্ট স্থাপন করা হয় যা স্থায়ীভাবে একটি প্রতিস্থাপন দাঁতকে ধরে রাখে, যা প্রাকৃতিক দাঁতের মতোই কাজ করে ও দেখতে লাগে।',
      treats_en: 'Permanent tooth loss, multiple missing teeth', treats_bn: 'স্থায়ী দাঁত হারানো, একাধিক দাঁত হারানো',
      price: 40000, duration_minutes: 90, icon: 'implant'
    },
    {
      name_en: 'Gum (Periodontal) Treatment', name_bn: 'মাড়ির (পেরিওডন্টাল) চিকিৎসা',
      short_en: 'Treat bleeding or infected gums', short_bn: 'রক্তপাত বা সংক্রমিত মাড়ির চিকিৎসা',
      detail_en: 'Deep cleaning below the gumline and targeted therapy to treat gum inflammation and infection, preventing tooth loss.',
      detail_bn: 'মাড়ির নিচে গভীর পরিষ্কার এবং লক্ষ্যভিত্তিক থেরাপির মাধ্যমে মাড়ির প্রদাহ ও সংক্রমণ চিকিৎসা করা হয়, যা দাঁত হারানো প্রতিরোধ করে।',
      treats_en: 'Bleeding gums, gum disease, periodontitis, bad breath', treats_bn: 'মাড়ি দিয়ে রক্তপাত, মাড়ির রোগ, পেরিওডন্টাইটিস, মুখের দুর্গন্ধ',
      price: 3000, duration_minutes: 45, icon: 'gum'
    },
    {
      name_en: 'Pediatric Dentistry', name_bn: 'শিশু দন্ত চিকিৎসা',
      short_en: 'Gentle dental care for children', short_bn: 'শিশুদের জন্য যত্নশীল দন্ত চিকিৎসা',
      detail_en: 'Child-friendly examinations, cavity treatment, and preventive care designed to keep young patients comfortable and calm.',
      detail_bn: 'শিশুবান্ধব পরীক্ষা, ক্যাভিটি চিকিৎসা এবং প্রতিরোধমূলক যত্ন যা ছোট রোগীদের স্বাচ্ছন্দ্য ও শান্ত রাখতে ডিজাইন করা হয়েছে।',
      treats_en: "Children's cavities, milk tooth problems, early orthodontic issues", treats_bn: 'শিশুদের ক্যাভিটি, দুধ দাঁতের সমস্যা, প্রাথমিক অর্থোডন্টিক সমস্যা',
      price: 1000, duration_minutes: 30, icon: 'kids'
    },
    {
      name_en: 'Dentures', name_bn: 'ডেনচার (কৃত্রিম দাঁত)',
      short_en: 'Removable replacement for lost teeth', short_bn: 'হারানো দাঁতের খুলনযোগ্য প্রতিস্থাপন',
      detail_en: 'Custom-fitted full or partial dentures restore the ability to chew and speak comfortably after tooth loss.',
      detail_bn: 'কাস্টম-ফিটেড সম্পূর্ণ বা আংশিক ডেনচার দাঁত হারানোর পর চিবানো ও কথা বলার স্বাচ্ছন্দ্য ফিরিয়ে দেয়।',
      treats_en: 'Full or partial tooth loss', treats_bn: 'সম্পূর্ণ বা আংশিক দাঁত হারানো',
      price: 12000, duration_minutes: 60, icon: 'denture'
    },
    {
      name_en: 'Emergency Dental Care', name_bn: 'জরুরি দন্ত চিকিৎসা',
      short_en: 'Urgent care for sudden pain or injury', short_bn: 'হঠাৎ ব্যথা বা আঘাতের জন্য জরুরি সেবা',
      detail_en: 'Prompt treatment for sudden severe toothache, broken teeth from trauma, or swelling that needs immediate attention.',
      detail_bn: 'হঠাৎ তীব্র দাঁত ব্যথা, আঘাতের কারণে ভাঙা দাঁত, বা ফোলাভাবের জন্য তাৎক্ষণিক মনোযোগ প্রয়োজনীয় দ্রুত চিকিৎসা।',
      treats_en: 'Dental trauma, sudden severe pain, swelling, knocked-out tooth', treats_bn: 'দাঁতের আঘাত, হঠাৎ তীব্র ব্যথা, ফোলাভাব, দাঁত পড়ে যাওয়া',
      price: 1500, duration_minutes: 30, icon: 'emergency'
    }
  ];

  const insertService = db.prepare(`
    INSERT INTO services (name_en,name_bn,short_en,short_bn,detail_en,detail_bn,treats_en,treats_bn,price,duration_minutes,icon)
    VALUES (@name_en,@name_bn,@short_en,@short_bn,@detail_en,@detail_bn,@treats_en,@treats_bn,@price,@duration_minutes,@icon)
  `);
  const insertMany = db.transaction((rows) => rows.forEach((r) => insertService.run(r)));
  insertMany(services);

  // A couple of sample appointments + an approved review so the UI has data to show
  db.prepare(`INSERT INTO appointments (patient_id, doctor_id, service_id, appt_date, appt_time, status, patient_note)
              VALUES (?,?,?,date('now','+2 day'),'11:00 AM','confirmed','Sensitive to cold water on the lower left tooth.')`)
    .run(patientId, doctorId, 1);

  db.prepare(`INSERT INTO reviews (patient_id, doctor_id, rating, comment, approved) VALUES (?,?,?,?,1)`)
    .run(patientId, doctorId, 5, 'Very caring and gentle. Explained everything clearly before starting treatment.');

  console.log('Seed complete.');
  console.log('Doctor login: doctor@dentalcare.test / doctor123');
  console.log('Patient login: patient@dentalcare.test / patient123');
} else {
  console.log('Database already has data, skipping seed.');
}
