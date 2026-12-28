// What kind of growth each country has. Species: 0 to 2 broad crowns, 3
// fir, 4 a slim cypress; 11 fern, 12 grass, 13 flowers, 14 shrub, 15 weed.
const {pow}=Math
export const flora={
  delta:{
    row:{gap:[8,17],near:[10.5,14.5],skip:.16,gaps:.17,tall:[8.6,14.5],pick:v=>v<.62?0:1,second:.35},
    wood:{n:250,reach:215,tall:[8.2,17.5],pick:(v,w,home)=>home>.5&&w<.3?2:v<.6?0:1,open:.40,back:52},
    brush:330,grass:215,hue:[.86,1.02]
  },
  tea:{
    row:{gap:[11,24],near:[7.5,13],skip:.34,gaps:.02,tall:[10,17],pick:v=>v<.6?1:0,second:.2,away:(home,work)=>work>.45},
    wood:{n:330,reach:225,tall:[12,23],pick:(v,w)=>v<.42?0:v<.8?1:2,open:.36,back:20,loose:.05},
    // Rain forest that meets over the road.
    jungle:{from:.42,gap:[2.6,6.4],near:[2.6,11],tall:[16,26],pick:v=>v<.45?0:v<.74?1:2,floor:190},
    // Slim shade trees in lines over the tea.
    shade:{pitch:15,tall:[9.5,14],species:1,girth:.72,reach:200},
    brush:250,grass:230,hue:[.84,.99]
  },
  alp:{
    row:{gap:[8,14],near:[3.4,8.5],skip:.10,gaps:-.3,tall:[12,17],pick:()=>0,second:.4},
    wood:{n:380,reach:230,tall:[12,24],pick:()=>0,open:.30,back:10,loose:.04},
    // Up to which draw, species, dye (4: red or gold).
    seasons:[
      [[.44,4,0],[.74,3,0],[.86,0,0],[1.1,2,0]],
      [[.58,1,1],[.70,0,1],[.80,3,0],[.92,0,0],[1.1,2,0]],
      [[.34,1,2],[.56,0,4],[.68,2,3],[.86,3,0],[1.1,4,0]]
    ],
    brush:270,grass:230,hue:[.90,1.04]
  },
  port:{
    row:{gap:[13,27],near:[7.5,12],skip:.22,gaps:-.05,tall:[8,14.5],pick:v=>v<.6?0:1,second:.2},
    wood:{n:300,reach:220,tall:[10,19],pick:v=>v<.5?0:v<.85?1:2,open:.36,back:16,loose:.03},
    // Up to which draw a tree is in flower, and in which colour.
    bloom:[[.09,4],[.13,5],[.17,6]],
    // Casuarinas: tall, thin and soft, in rows behind the beach.
    belt:{gap:[3.4,6.2],rows:4,near:7,pitch:4.6,tall:[11,17],species:3,girth:.66},
    brush:230,grass:215,hue:[.86,1.02]
  },
  tide:{
    row:{gap:[10,20],near:[9,14],skip:.2,gaps:.05,tall:[8,13],pick:v=>v<.6?1:0,second:.3},
    wood:{n:430,reach:215,tall:[7,13],pick:v=>v<.52?1:v<.86?0:2,open:.40,back:14,loose:.02},
    jungle:{from:.42,gap:[2.8,6.6],near:[5,16],tall:[7,12],pick:v=>v<.55?1:v<.86?0:2,floor:110},
    brush:210,grass:200,hue:[.80,.95]
  },
  city:{
    row:{gap:[13,26],near:[8.4,11],skip:.2,gaps:-.2,tall:[7.5,12.5],pick:v=>v<.6?0:1,second:.12},
    wood:{n:210,reach:215,tall:[8,16],pick:v=>v<.55?0:v<.85?1:2,open:.36,back:10,loose:.05},
    bloom:[[.15,4],[.22,5],[.28,6]],
    brush:80,grass:150,hue:[.86,1.0]
  }
}
