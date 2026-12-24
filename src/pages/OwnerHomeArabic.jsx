import React from 'react';
import { Link } from 'react-router-dom';
import HomeWeek from '../components/HomeWeek.jsx';

const serviceNames = {
  Cleaning: 'تنظيف المنزل',
  Housekeeping: 'ترتيب المنزل',
  Gardening: 'العناية بالحديقة',
  'Dog walking': 'تمشية الكلاب',
  'House management': 'إدارة المنزل',
  Driving: 'سائق خاص',
  Cooking: 'الطبخ',
  Nursing: 'تمريض منزلي',
  Caretaking: 'رعاية منزلية',
  Nanny: 'رعاية الأطفال',
};

function Arrow() {
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 12H4m7-7-7 7 7 7" />
  </svg>;
}

export default function OwnerHomeArabic({bookings, appointment, selectedDate, onSelectDate, art}) {
  const time = appointment?.time?.replace(/[0-9]/g, digit => '٠١٢٣٤٥٦٧٨٩'[Number(digit)])
    .replace(/\bAM\b/gi, 'ص').replace(/\bPM\b/gi, 'م');

  return <main className="owner-home-arabic" dir="rtl" lang="ar">
    <section className="owner-ar-store" aria-labelledby="owner-ar-store-title">
      <div>
        <h2 id="owner-ar-store-title">متجر البيت<br />والعناية</h2>
        <p>عروض مخصوص لبيتك</p>
        <Link to="/store" className="owner-ar-store-link" data-interactive>شوف العروض <Arrow /></Link>
      </div>
      <img src={art.store} alt="" />
    </section>

    <HomeWeek locale="ar-EG" selected={selectedDate} onSelect={onSelectDate} bookings={bookings} />

    <section className="owner-ar-organized" aria-labelledby="owner-ar-organized-title">
      <h2 id="owner-ar-organized-title">بيتك، كله مظبوط</h2>
      <div className="owner-ar-card-row owner-ar-card-row--appointments">
        <Link to="/services" className="owner-ar-card owner-ar-helper" data-interactive>
          <img src={art.helper} alt="" />
          <h3>دوّر على مساعد</h3>
          <p>تصفّح الخدمات</p>
        </Link>
        <Link to="/schedule" className="owner-ar-card owner-ar-schedule" data-interactive>
          <h3>المواعيد</h3>
          <p aria-live="polite">{appointment ? <>
            <bdi>{serviceNames[appointment.service] || appointment.service}</bdi>{time && <> · <bdi dir="ltr">{time}</bdi></>}
          </> : 'مفيش حجوزات في اليوم ده'}</p>
          <img src={art.schedule} alt="" />
          <span className="owner-ar-card-action">كل المواعيد <Arrow /></span>
        </Link>
      </div>
      <div className="owner-ar-card-row owner-ar-card-row--updates">
        <Link to="/monitoring" className="owner-ar-card owner-ar-monitoring" data-interactive>
          <h3>المراقبة</h3>
          <p>خليك مطمّن على بيتك</p>
          <span className="owner-ar-camera-status">الكاميرا متصلة</span>
          <img data-morph="art:camera" src={art.monitoring} alt="" />
          <span className="owner-ar-card-action">افتح <Arrow /></span>
        </Link>
        <Link to="/chats" className="owner-ar-card owner-ar-chats" data-interactive>
          <h3>المحادثات</h3>
          <p>كلم المساعدين</p>
          <img src={art.chats} alt="" />
        </Link>
      </div>
    </section>

    <Link to="/services" className="owner-ar-discover" data-interactive>
      <img src="/assets/9ca33.svg" alt="" />
      <span><strong>محتاج مساعدة في الاختيار؟</strong><small>اكتشف الخدمات</small></span>
      <Arrow />
    </Link>
  </main>;
}
