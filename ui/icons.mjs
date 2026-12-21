// Original 24px line icons
const shapes={
help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 0 1 6 0c0 2.6-3 2.5-3 5M12 17h.01',
globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20Z',
moon:'M20.8 14a9 9 0 0 1-11-11 9.2 9.2 0 1 0 11 11Z',
sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
flask:'M9 3h6m-5 0v7L4 19q0 2 2 2h12q2 0 2-2l-6-9V3M7 15q3-2 5 0t5 0',
text:'M4 5h16M4 10h12M4 15h16M4 20h9',
file:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8M8 16h6',
code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 0-4 0 2 2 0 1 0 4 0M17 17a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
edit:'M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M9 15l1-4L19 2l3 3-9 9zM17 4l3 3',
trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',
paste:'M8 5H5v16h8M16 5h3v4M9 3h6v4H9zM11 11h10v10H11zM14 15h4m-4 3h3',
copy:'M9 9h12v12H9zM5 15H3V3h12v2',
upload:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6',
download:'M12 3v13m-5-5 5 5 5-5M4 15v6h16v-6',
arrow:'M4 12h16m-7-7 7 7-7 7',
spark:'M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6M19 17v4m-2-2h4',
shield:'M12 2q4 3 9 3 0 13-9 17Q3 18 3 5q5 0 9-3ZM8 12l3 3 5-6',
left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',close:'M5 5l14 14M19 5 5 19'
};
export function icon(name){
 if(!shapes[name])throw new Error(name);
 return '<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[name]+'"/></svg>';
}
