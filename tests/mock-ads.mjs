export const creative = `{
     const script=document.currentScript, id=script.src.split('/').pop();
     if(script.src.includes('/21/')){
       document.getElementById('container-'+id).innerHTML='<a style="display:block;padding:50px;background:#193b40;color:white">Mock native ad</a>';
     } else {
       const {key,width,height}=window.atOptions;
       if(key!==id) throw Error("atOptions collision");
       const f=document.createElement('iframe');
       f.width=width;f.height=height;
       f.srcdoc='<style>body{margin:0;background:#213841;color:#e2f7ef;display:grid;place-items:center;font:15px system-ui}</style>Mock banner · '+width+' × '+height;
       script.parentNode.append(f);
     }}`;

// Apply only to disposable Playwright pages and intercept both hosted scripts.
export async function mockAds(page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "playverse.adsterra.v1",
      JSON.stringify({ value: "allow", expires: Date.now() + 600000 }),
    );
  });
  await page.route("https://bauval.org/**", (route) =>
    route.fulfill({ contentType: "text/javascript", body: creative }),
  );
  await page.route("**/_vercel/insights/script.js", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
}
