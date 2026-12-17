"use strict";
const AcademiaV6=(()=>{
  // Mínimos por item em ordem I, II, III. Cenário comum, sem exceções.
  const rules=[
    ["Regressão linear",1,"Caracterização|Amostra|Identificação|Extrapolação|Teste t|Teste F",[6,10,16],["111111","121222","232333"]],
    ["Fatores",3,"Caracterização|Amostra|Identificação|Ajuste conjunto",[4,6,10],["1111","1212","2323"]],
    ["Quantificação de custo",6,"Custo direto|BDI|Depreciação física",[3,5,7],["111","221","322"]],
    ["Involutivo",8,"Projeto|Preço de venda|Custos|Prazos|Taxas|Modelo|Mercado|Cenários|Sensibilidade",[9,13,22],["111111111","121112221","232223332"]],
    ["Evolutivo",10,"Terreno|Reedição|Comercialização",[3,5,8],["111","221","332"]]
  ];
  function grade(m,items,extra){
    const [,,fields,min,levels]=rules[m];
    if(items.length!==fields.split("|").length||items.some(v=>![0,1,2,3].includes(v)))return null;
    const points=items.reduce((a,b)=>a+b,0),trace=[];
    for(let i=2;i>=0;i--){
      const missing=[...levels[i]].flatMap((v,j)=>items[j]<Number(v)?[j+1]:[]);
      const blocked=i===2&&!extra;
      trace.push({level:i+1,min:min[i],missing,blocked});
      if(!blocked&&!missing.length&&points>=min[i])return {level:i+1,points,trace};
    }
    return {level:0,points,trace};
  }
  function precision(c,l,u,confidence=80){
    if(confidence!==80||![c,l,u].every(Number.isFinite)||!(c>0&&l<=c&&c<=u&&u>l))return null;
    const percent=100*(u-l)/c;
    return {percent,level:percent<=30?3:percent<=40?2:percent<=50?1:0};
  }
  const sum=a=>a.reduce((x,y)=>x+y,0);
  function fit(data,x){
    const n=data.length,m=sum(data.map(d=>d.area))/n,y=sum(data.map(d=>d.total))/n;
    const xx=sum(data.map(d=>(d.area-m)**2));
    if(n<4||!xx)throw Error("Amostra insuficiente ou área constante");
    const b=sum(data.map(d=>(d.area-m)*(d.total-y)))/xx;
    const predict=a=>y+b*(a-m),h=a=>1/n+(a-m)**2/xx;
    const rss=sum(data.map(d=>(d.total-predict(d.area))**2)),s=Math.sqrt(rss/(n-2));
    const points=data.map(d=>{
      const fitted=predict(d.area),e=d.total-fitted,H=h(d.area),r=e/(s*Math.sqrt(1-H));
      const sd=Math.sqrt((rss-e*e/(1-H))/(n-3)),t=e/(sd*Math.sqrt(1-H));
      return {...d,fitted,e,H,r,t,cook:r*r*H/(2*(1-H)),dffits:t*Math.sqrt(H/(1-H)),
        slope:t*(d.area-m)/Math.sqrt(xx*(1-H)),loo:e/(1-H)};
    });
    return {points,b,s,value:predict(x),h:h(x),rmse:Math.sqrt(sum(points.map(p=>p.loo**2))/n)};
  }
  function schedule(previous,correct,at,days=[1,3,7,15,30]){
    const step=correct?Math.min((previous?.step??-1)+1,days.length-1):0;
    return {step,due:at+86400000*days[step]};
  }
  const weights=[10,20,15,15,20,10,10];
  function score(values,critical){
    if(values.length!==7||values.some(v=>!Number.isFinite(v)||v<0||v>10))return null;
    const grade=sum(values.map((v,i)=>v*weights[i]))/100;
    return {grade,pass:grade>7&&critical===true};
  }
  return {grade,rules,fit,precision,schedule,score,weights};
})();
if(typeof module!=="undefined")module.exports=AcademiaV6;
