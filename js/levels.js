/* Map key
   .  grass      ,  trail     #  ledge (2 stone to step)   ~  gap (1 log to bridge)   C  camp   F  picket fence
   r  rock (+1 stone)         R  boulder: iron pick (+3)
   t  young pine (+1 log)     T  tall pine: iron axe (+3)   L  fallen log (+2)   b  broken rail (+1 log)
   o  dirt mound (Moss digs; contents from `buried`, in reading order)
   1 2  burrow ends: iron shovel to open, Moss only
   p a s  iron pick / axe / shovel      l  log pile   n  lantern   *  flower   E M H  starting spots */
window.LEVELS = [
{ name:'Three Friends, One Trail', say:'Arrow keys or a tap to walk. Ember smashes rocks, Honey fells pines, Moss digs dirt. Get all three to the dashed camp.',
  map:['############','##.*#..*#..#','#E..#...#.#C','#M,,r,,,t,oC','#H..#...#.#C','##..#..*##.#','############','############'], buried:['']},
{ name:'Mind the Gap', say:'One log bridges one square of gap. Tap the gap, or face it and press Space. Look for the narrow spot.',
  map:['..t...~~.*..','.*....~~....','.E....~.....','M,,,,,~~,,CC','.H....~~..C.','..b...~~....','......~~~~~.','......~~*~..']},
{ name:'Stone Steps', say:'Two stones make steps up a ledge. Rocks are where you find stones.',
  map:['....#....#..','.E..#..r.#.*','....#....#..','M,,,#,,,,#CC','.r..#....#C.','.H..#..r.#..','.r..##.###*.','....#.*.r#..']},
{ name:'Iron Under Earth', say:'A rusty pick only chips a boulder. Moss smells iron under one of these mounds.',
  map:['#.o.#...*###','E...#..r.###','.r..#....~..','M,,,R,,,,~CC','.o..#....~C.','.H..#.t..~~~','....####..~*','.o.*###..~~.'], buried:['','l','p']},
{ name:'Moss Goes Under', say:'With an iron shovel Moss can open burrows. Only Moss fits down there.',
  map:['.....~~..a..','.E...~~.....','..1..~~..1..','M,,,,~~,,,CC','.H...~~...C.','.T...~~..*..','.....~~~~~..','.s.*.~~~*~..']},
{ name:'Lamplighters', night:true, say:'Night falls. Light every lantern before making camp, and spend your stones wisely.',
  map:['..n..#..r.s*','.E...#...t..','.....#.r.~~~','M,,,,r,,,~*~','.H...#...~~~','..t..#.1...n','############','n*.1##,,,CCC']},
{ name:'Spend It Well', say:'There is a quick way to camp, and a way that picks every flower.',
  map:['E..~..t~...*','M..~...~....','H..~.#.~.L..',',,,~,#,~,,,,','t..~*..~...~','~~~~~~~~~~~~','...~.*.....~','.*.~...r.CCC']},
{ name:'Tall Timber', say:'The tallest pines are worth three logs, to whoever carries an iron axe.',
  map:['..T..#a.#...','.E...#..#.*.','..r..#r.#...','M,,,,#,,R,,~','.H...#r.#..~','..r..###~~~~','.....~..~CCC','.*.p.~*.~..C']},
{ name:'Home by Lanternlight', night:true, say:'The last camp before home. Everything you have learned, in the dark.',
  map:['E.r.#n.s~..T','M...#...~...','H.t.#.o.~.n.',',,,,#,,,~,,,','.r..#.r.~.1.','..*.####~~~~','###~~..1#...','n.o~*a.##CCC'], buried:['l','*']},
];
