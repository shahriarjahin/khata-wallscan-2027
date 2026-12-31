// Binary page identifiers, 7 x 7 cells, each 2 mm. Origin (102, 8) mm on A4.
export const marks=[
 '1001001010101000111001111111001110001010101001001', // Snowflake
 '0110110111111111111111111111011111000111000001000', // Heart
 '0001000001110001101101100011011011000111000001000', // Kite
 '1111111111011111000111110111111111110000001000000', // Flag
 '0011100001110011000111101011110001100111000011100', // Flower
 '0001000011111011111111111111000100001010000111000', // Umbrella
 '0001000001100001110101111011000000011111110111110', // Sailboat
 '0000000001110101111111101110011111100111010000000', // Fish
 '0001111001111101111011111011111011011011001011000', // Leaf
 '1100011111011111111110011100111111111101111100011', // Butterfly
 '0001000001110001111100011100011111011111110001000', // Tree
 '0001000001110011111110111110001110001101101100011', // Star
];

// Sample the interior of every block. Try small offsets for imperfect corner alignment.
export function monthFromSign(meter,project){
 let best=null;
 for(const dx of [0,-.65,.65])for(const dy of [0,-.65,.65]){
  const values=Array.from({length:49},(_,k)=>meter(project,102.5+k%7*2+dx,8.5+Math.floor(k/7)*2+dy,1,1,3,3));
  const sorted=values.slice().sort((a,b)=>a-b);
  const span=sorted[43]-sorted[5];
  if(span<55)continue;
  const cutoff=(sorted[43]+sorted[5])/2;
  const score=marks.map((bits,i)=>{
   let errors=0;
   for(let k=0;k<49;k++)if((values[k]<cutoff)!==(bits[k]==='1'))errors++;
   return {errors,month:i+1};
  }).sort((a,b)=>a.errors-b.errors);
  if(score[0].errors>4||score[1].errors-score[0].errors<4)continue;
  if(!best||score[0].errors<best.errors)best=score[0];
  if(!score[0].errors)return score[0].month;
 }
 return best?.month||null;
}
