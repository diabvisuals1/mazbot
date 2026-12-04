import React from 'react';

// Reuse the original MAZBOT artwork: same materials, lighting and camera angle.
export function visualFor(context='') {
 const value=context.toLowerCase();
 if(/clean|laundry|housekeep/.test(value))return '4d9d1.png';
 if(/cook|meal/.test(value))return 'a130b.png';
 if(/garden/.test(value))return 'bc4a7.png';
 if(/walk|driv/.test(value))return 'dfcf3.png';
 if(/nanny/.test(value))return 'e49e4.png';
 if(/nurs|care|medical/.test(value))return '35a6b.png';
 if(/chat|support|assistant|message/.test(value))return 'ce296.png';
 if(/document|verif|complet|confirm/.test(value))return '265f7.png';
 if(/location|track|address/.test(value))return 'dfcf3.png';
 if(/device|camera|monitor/.test(value))return '9d2af.png';
 if(/helper|team|job|experience/.test(value))return 'e49e4.png';
 if(/schedule|request|booking|order/.test(value))return 'a362e.png';
 if(/profile|setting|payment|budget/.test(value))return 'c7808.png';
 return 'b713a.png';
}
export function BrandVisual({context,src,className=''}) {
 return <img className={'brand-visual '+className} src={src||'/assets/'+visualFor(context)} alt="" draggable={false}/>;
}
export function BrandIcon({name='arrow',filled=false}) {
 const paths={arrow:'M5 12h14m-6-6 6 6-6 6',back:'M19 12H5m6-6-6 6 6 6',chevron:'m9 5 7 7-7 7',heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2-2v4m10-4v4M3 10h18m-12 5 2 2 4-4',
  clock:'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  person:'M15.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2',
  check:'m5 12 4 4L19 6',
  pause:'M9 5v14m6-14v14',
  camera:'M7 5h2l2-2h3l2 2h2a3 3 0 0 1 3 3v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a3 3 0 0 1 3-3Zm5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  search:'M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15Zm5.5-2 4 4',
  filter:'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6',
  add:'M12 5v14m-7-7h14',
  pin:'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
 };
 return <svg className="brand-icon" width="22" height="22" viewBox="0 0 24 24" fill={filled?'currentColor':'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]||paths.arrow}/></svg>;
}
