// Small coasters built the way players build them, for t27.
module.exports={
 starter:[['station'],['lift',{h:22,a:45}],['drop',{h:21,a:55}],['turn',{dir:'R',ang:180,r:16}],['airtime',{h:6,len:44}],['hill',{h:4,len:32}]],
 looper:[['station'],['lift',{h:32,a:45}],['drop',{h:30,a:65}],['loop',{r:8.5,dir:'R'}],['turn',{dir:'R',ang:180,r:18}],['corkscrew',{dir:'R',len:28}],['turn',{dir:'R',ang:90,r:16}],['airtime',{h:6,len:46}]],
 dull:[['station'],['lift',{h:26,a:35}],['drop',{h:24,a:42}],['straight',{len:40}],['turn',{dir:'L',ang:180,r:22}],['straight',{len:40}],['hill',{h:3,len:40}],['turn',{dir:'L',ang:90,r:20}]],
 launch:[['station'],['launch',{len:44,v:24}],['airtime',{h:12,len:62}],['turn',{dir:'R',ang:180,r:20}],['zerog',{dir:'R',h:6,len:40}],['turn',{dir:'R',ang:120,r:17}],['hill',{h:5,len:36}]],
 family:[['station'],['lift',{h:12,a:30}],['drop',{h:10,a:35}],['turn',{dir:'R',ang:180,r:14}],['hill',{h:3,len:34}],['helix',{dir:'R',turns:1,r:12,climb:-1}]],
 rough:[['station'],['lift',{h:38,a:50}],['drop',{h:36,a:80}],['turn',{dir:'R',ang:200,r:13}],['loop',{r:7,dir:'R'}],['turn',{dir:'L',ang:120,r:12}],['airtime',{h:10,len:40}],['turn',{dir:'R',ang:120,r:12}]]
};
