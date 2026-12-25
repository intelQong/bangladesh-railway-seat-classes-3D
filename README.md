**বাংলা** · [English](README.en.md)

# বাংলাদেশের ট্রেন খুঁজুন

কোন ট্রেন কোথায় যায়, কোথায় থামে, কবে বন্ধ, ভাড়া কত, আর টিকিটে লেখা `F_BERTH` বা `SHOVAN` মানে কী, সব এক জায়গায়।

**[ওয়েবসাইট খুলুন](https://intelqong.github.io/bangladesh-railway-seat-classes-3D/)** · [টিকিটের শ্রেণির মানে](https://intelqong.github.io/bangladesh-railway-seat-classes-3D/classes.html)

![মানচিত্রে ঢাকা থেকে খুলনার ট্রেনের পথ](img/finder.jpg)

> এটি একটি স্বাধীন প্রকল্প। বাংলাদেশ রেলওয়ে এটি চালায় না এবং এখানে টিকিট বিক্রি হয় না। যাত্রার আগে [সরকারি টিকিট সাইটে](https://eticket.railway.gov.bd/) দেখে নিন।

## যা যা আছে

- মানচিত্রে চাপ দিয়ে, নাম লিখে বা ট্রেনের নম্বর দিয়ে খোঁজা
- আসল রেললাইন ধরে আঁকা পথ, থ্রিডি মানচিত্রে
- সময়, সব স্টেশন ও সাপ্তাহিক বন্ধের দিন (২৫ ডিসেম্বর ২০২৬-এ সংশোধিত)
- ভাড়া দেখার বোতাম: আপনার যাত্রার তথ্যসহ সরকারি টিকিট সাইট খোলে
- প্রতিটি শ্রেণির সহজ ব্যাখ্যা, পার্থক্য ও ভাড়া
- নয়টি শ্রেণির ভেতরের থ্রিডি দৃশ্য (আঁকা, মাপ আনুমানিক)

## টিকিটের শ্রেণি

| কোড | নাম | যা পাবেন | এসি |
|---|---|---|---|
| `SHULOV` | সুলভ | কাঠের বেঞ্চ | নেই |
| `SHOVAN` | শোভন | সমতল বেঞ্চ | নেই |
| `S_CHAIR` | শোভন চেয়ার | নিজের চেয়ার | নেই |
| `F_CHAIR` | প্রথম শ্রেণির চেয়ার | একটু চওড়া চেয়ার | নেই |
| `F_SEAT` | প্রথম শ্রেণির আসন | দিনে ৬ জনের কেবিনে আসন | নেই |
| `F_BERTH` | প্রথম শ্রেণির বার্থ | রাতে একই কেবিনে বিছানা, মোট ৪টি | নেই |
| `SNIGDHA` | স্নিগ্ধা | নিজের চেয়ার | আছে |
| `AC_S` | এসি সিট | দিনে কেবিনে বসার আসন | আছে |
| `AC_B` | এসি বার্থ | রাতে কেবিনে বিছানা | আছে |

## ভাড়া

রেলওয়ের হারে হিসাব করা: প্রতি কিলোমিটার ০.৩৯ টাকা × শ্রেণির গুণক, সঙ্গে প্রথম শ্রেণি ও এসিতে ১৫% ভ্যাট এবং বার্থে ৫০ টাকা বেডিং। দামগুলো Smart Route BD-তে প্রকাশিত ডিসেম্বর ২০২৬-এর ই-টিকিটের ভাড়ার সঙ্গে মেলানো। এখন ৬১৮ জোড়া স্টেশনের ভাড়া আছে। মাঝপথের স্টেশন থেকে উঠলে কাছাকাছি হিসাব দেখানো হয়, পাশে ≈ চিহ্ন থাকে।

## নিজের কম্পিউটারে চালানো

```bash
git clone https://github.com/intelQong/bangladesh-railway-seat-classes-3D.git
cd bangladesh-railway-seat-classes-3D
python3 -m http.server   # http://localhost:8000

npm install              # Node.js 22.18+
npm test
npm run build            # src/ → js/
```

## সাহায্য করুন

ভুল পেলে বা নিজের তোলা বগির ছবি দিতে চাইলে [ইস্যু খুলুন](https://github.com/intelQong/bangladesh-railway-seat-classes-3D/issues)।

## কৃতজ্ঞতা

- [bd-railway-data](https://github.com/hussain-ahmed2/bd-railway-data), Hussain Ahmed (MIT)
- [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL), [OpenFreeMap](https://openfreemap.org/), [OpenMapTiles](https://openmaptiles.org/)
- [MapLibre GL JS](https://maplibre.org/), [Three.js](https://threejs.org/)
- [Smart Route BD](https://smartroutebd.com/): রেলওয়ের ই-টিকিটের ভাড়া
- [Bangladesh Railway](https://railway.gov.bd/), [Prothom Alo](https://www.prothomalo.com/bangladesh/district/almeh2358j), [UnseenBD](https://unseenbd.com/en/train/suborno-express-702)
- [Seat 61](https://www.seat61.com/Bangladesh.htm), [Railway Tickets BD](https://railwayticketsbd.com/bangladesh-railway-seat-information/)

## লাইসেন্স

অবাণিজ্যিক ব্যবহার বিনা মূল্যে। **বাণিজ্যিক ব্যবহারে লিখিত অনুমতি লাগবে।** কোড: [PolyForm Noncommercial 1.0.0](LICENSE.md)। লেখা ও ছবি: [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)। অন্যদের তথ্য ও লাইব্রেরি তাদের নিজস্ব লাইসেন্সেই থাকে।
