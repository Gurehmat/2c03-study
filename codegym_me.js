// 2ME3 Code gym: random Java trace generators + write-it exercises.
// Each trace generator returns {t: topic, code, out, why}. out is exactly what Java prints.
{
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const jdiv = (a, b) => Math.trunc(a / b);          // Java int division truncates toward 0
  const dbl = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x)); // Java prints 3.0, 3.5

  const G = [];

  // 1. int division, %, casting
  G.push(() => {
    const a = R(7, 29), b = R(2, 6), d = R(1, 9) + R(1, 9) / 10;
    return { t: 'Division & casting', code:
`int a = ${a};
int b = ${b};
System.out.println(a / b);
System.out.println(a % b);
double c = a / b;
System.out.println(c);
System.out.println(a / (double) b > ${jdiv(a, b)});
int n = (int) ${d.toFixed(1)};
System.out.println(n);`,
      out: [jdiv(a, b), a % b, dbl(jdiv(a, b)), String(a / b > jdiv(a, b)), Math.trunc(d)].join('\n'),
      why: `${a} / ${b} with two ints drops the decimal: ${jdiv(a, b)}. ${a} % ${b} is the remainder: ${a % b}. c = a / b does the int division FIRST (${jdiv(a, b)}) then stores it in a double, printing ${dbl(jdiv(a, b))}. Casting b to double makes real division (${(a / b).toFixed(3)}...), so the comparison is ${a / b > jdiv(a, b)}. (int) ${d.toFixed(1)} chops the decimal: ${Math.trunc(d)}.` };
  });

  // 2. ++ / --
  G.push(() => {
    let i = R(2, 9); const i0 = i;
    const ops = [];
    const steps = [];
    const lines = [`int i = ${i};`];
    const forms = ['i++', '++i', 'i--', '--i'];
    for (let k = 0; k < 3; k++) {
      const f = pick(forms), v = 'abc'[k];
      let val;
      if (f === 'i++') { val = i; i++; } else if (f === '++i') { i++; val = i; } else if (f === 'i--') { val = i; i--; } else { i--; val = i; }
      lines.push(`int ${v} = ${f};`);
      ops.push(val);
      steps.push(`${v} = ${f}: ${f[0] === 'i' ? 'use ' + val + ', then i becomes ' + i : 'i becomes ' + i + ', then use it'} → ${v} = ${val}`);
    }
    lines.push('System.out.println(a + " " + b + " " + c + " " + i);');
    return { t: 'Increment / decrement', code: lines.join('\n'), out: `${ops[0]} ${ops[1]} ${ops[2]} ${i}`,
      why: `Start i = ${i0}. ` + steps.join('. ') + `. Final i = ${i}.` };
  });

  // 3. String + order
  G.push(() => {
    const a = R(1, 9), b = R(1, 9), s = pick(['x', 'A', 'hi']);
    return { t: 'String concatenation', code:
`System.out.println(${a} + ${b} + "${s}");
System.out.println("${s}" + ${a} + ${b});
System.out.println("${s}" + (${a} + ${b}));
System.out.println(${a} + "" + ${b});`,
      out: `${a + b}${s}\n${s}${a}${b}\n${s}${a + b}\n${a}${b}`,
      why: `Java goes left to right. Before a String appears, + is math (${a}+${b}=${a + b}). Once a String is involved, + glues text. Brackets force the math first.` };
  });

  // 4. if / else if
  G.push(() => {
    const x = R(-5, 25), t1 = R(3, 8), t2 = R(12, 18);
    let o;
    if (x < 0) o = 'negative'; else if (x < t1) o = 'small'; else if (x <= t2) o = 'medium'; else o = 'large';
    const even = x % 2 === 0;
    return { t: 'if / else', code:
`int x = ${x};
if (x < 0) System.out.println("negative");
else if (x < ${t1}) System.out.println("small");
else if (x <= ${t2}) System.out.println("medium");
else System.out.println("large");
if (x % 2 == 0 && x > ${t1}) System.out.println("even and big");
else System.out.println("nope");`,
      out: `${o}\n${even && x > t1 ? 'even and big' : 'nope'}`,
      why: `Only the FIRST true branch of an if/else-if chain runs. x = ${x} gives "${o}". Then x % 2 == 0 is ${even} and x > ${t1} is ${x > t1}, so && gives ${even && x > t1}.` };
  });

  // 5. for loop accumulate
  G.push(() => {
    const s = R(0, 3), e = R(6, 12), st = R(1, 3);
    let sum = 0, cnt = 0, last = null; const seen = [];
    for (let i = s; i < e; i += st) { sum += i; cnt++; last = i; seen.push(i); }
    return { t: 'for loops', code:
`int sum = 0;
int count = 0;
for (int i = ${s}; i < ${e}; i += ${st}) {
    sum += i;
    count++;
}
System.out.println(sum + " " + count);`,
      out: `${sum} ${cnt}`,
      why: `i takes the values ${seen.join(', ')} (stops before reaching ${e}). Sum = ${seen.join(' + ')} = ${sum}, count = ${cnt}.` };
  });

  // 6. while with continue / break
  G.push(() => {
    const start = R(8, 14), stop = R(2, 4), skipMod = pick([2, 3]);
    let b = start; const out = []; const tr = [];
    while (b > 0) {
      b--;
      if (b % skipMod === 0) { tr.push(`b=${b} skip`); continue; }
      if (b === stop) { tr.push(`b=${b} break`); break; }
      out.push(`b is ${b}`); tr.push(`b=${b} print`);
    }
    return { t: 'while, continue, break', code:
`int b = ${start};
while (b > 0) {
    b--;
    if (b % ${skipMod} == 0) continue;
    if (b == ${stop}) break;
    System.out.println("b is " + b);
}`,
      out: out.join('\n'),
      why: `Trace: ${tr.join(' → ')}. continue jumps back to the condition; break leaves the loop completely.` };
  });

  // 7. do-while
  G.push(() => {
    const b0 = R(3, 9), lim = R(0, 2);
    let b = b0; const out = []; const tr = [];
    do { b -= 2; out.push(`b = ${b}`); tr.push(b); } while (b > lim);
    return { t: 'do-while', code:
`int b = ${b0};
do {
    b -= 2;
    System.out.println("b = " + b);
} while (b > ${lim});`,
      out: out.join('\n'),
      why: `The body runs BEFORE the check. b goes ${tr.join(', ')}; the loop stops once b > ${lim} is false (after printing ${tr[tr.length - 1]}).` };
  });

  // 8. switch fall-through
  G.push(() => {
    const day = R(1, 5);
    const lines = [];
    const cases = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu' };
    const brk = { 1: true, 2: false, 3: false, 4: true };
    let started = false;
    for (const k of [1, 2, 3, 4]) {
      if (k === day) started = true;
      if (started) { lines.push(cases[k]); if (brk[k]) break; }
    }
    if (!started) lines.push('Weekend?');
    return { t: 'switch fall-through', code:
`int day = ${day};
switch (day) {
    case 1: System.out.println("Mon"); break;
    case 2: System.out.println("Tue");
    case 3: System.out.println("Wed");
    case 4: System.out.println("Thu"); break;
    default: System.out.println("Weekend?");
}`,
      out: lines.join('\n'),
      why: day >= 5 ? 'No case matches, so default runs.' : `Execution starts at case ${day} and keeps falling into the next cases until it hits a break.` };
  });

  // 9. try / catch / finally
  G.push(() => {
    const n = R(6, 30), d = pick([0, 0, R(2, 5)]);
    const out = ['start'];
    if (d === 0) { out.push('caught'); } else { out.push('result ' + jdiv(n, d)); }
    out.push('finally', 'end');
    return { t: 'try / catch / finally', code:
`int n = ${n};
int d = ${d};
System.out.println("start");
try {
    int r = n / d;
    System.out.println("result " + r);
} catch (ArithmeticException e) {
    System.out.println("caught");
} finally {
    System.out.println("finally");
}
System.out.println("end");`,
      out: out.join('\n'),
      why: d === 0 ? 'Dividing an int by 0 throws ArithmeticException, so the rest of the try block is skipped, the catch runs, finally ALWAYS runs, and the program continues.' : `No exception: the try finishes (${n} / ${d} = ${jdiv(n, d)}), catch is skipped, finally still runs, then the program continues.` };
  });

  // 10. overloading vs overriding
  G.push(() => {
    const ownerDecl = pick(['Owner', 'Owner']), ownerReal = pick(['Owner', 'SuperOwner']);
    const petDecl = pick(['Pet', 'Dog']);
    const cast = petDecl === 'Pet' && Math.random() < 0.3;
    const sig = cast || petDecl === 'Dog' ? 'Dog' : 'Pet';
    const who = ownerReal === 'SuperOwner' ? 'SuperOwner: pamper a ' : 'Owner: care for a ';
    return { t: 'Overloading vs overriding', code:
`class Pet {}  class Dog extends Pet {}
class Owner {
    void care(Pet p) { System.out.println("Owner: care for a pet"); }
    void care(Dog d) { System.out.println("Owner: care for a dog"); }
}
class SuperOwner extends Owner {
    void care(Pet p) { System.out.println("SuperOwner: pamper a pet"); }
    void care(Dog d) { System.out.println("SuperOwner: pamper a dog"); }
}
// main:
${ownerDecl} o = new ${ownerReal}();
${petDecl} p = new Dog();
o.care(${cast ? '(Dog) p' : 'p'});`,
      out: who + sig.toLowerCase(),
      why: `Step 1 (compile time, overloading): the argument's DECLARED type is ${sig}${cast ? ' (because of the cast)' : ''}, so the signature is care(${sig}). Step 2 (run time, overriding): the object is really a ${ownerReal}, so ${ownerReal}'s version runs.` };
  });

  // 11. static counter
  G.push(() => {
    const k = R(2, 5);
    const lines = [];
    for (let i = 1; i <= k; i++) lines.push(`Counter c${i} = new Counter();`);
    return { t: 'static vs instance', code:
`class Counter {
    static int total = 0;
    int mine = 0;
    Counter() { total++; mine++; }
}
// main:
${lines.join('\n')}
System.out.println(Counter.total + " " + c1.mine + " " + c${k}.total);`,
      out: `${k} 1 ${k}`,
      why: `static total is ONE shared variable for the whole class, so after ${k} objects it's ${k} (also through any object, like c${k}.total). mine belongs to each object separately, so it's 1.` };
  });

  // 12. arrays + out of bounds
  G.push(() => {
    const len = R(3, 5), arr = Array.from({ length: len }, () => R(1, 9));
    const idx = pick([len - 1, len, R(0, len - 1)]);
    let sum = 0; for (const v of arr) sum += v;
    const bad = idx >= len;
    return { t: 'Arrays', code:
`int[] a = {${arr.join(', ')}};
int sum = 0;
for (int i = 0; i < a.length; i++) sum += a[i];
System.out.println(sum + " " + a.length);
try {
    System.out.println(a[${idx}]);
} catch (ArrayIndexOutOfBoundsException e) {
    System.out.println("out of bounds");
}`,
      out: `${sum} ${len}\n${bad ? 'out of bounds' : arr[idx]}`,
      why: `Indices go 0 to length-1 = ${len - 1}. ${bad ? `a[${idx}] is past the end, so it throws ArrayIndexOutOfBoundsException.` : `a[${idx}] is ${arr[idx]}.`}` };
  });

  // 13. nested loops
  G.push(() => {
    const r = R(2, 4), c = R(2, 4);
    let n = 0; for (let i = 0; i < r; i++) for (let j = i; j < c; j++) n++;
    const rows = []; for (let i = 0; i < r; i++) rows.push('*'.repeat(Math.max(0, c - i)));
    return { t: 'Nested loops', code:
`for (int i = 0; i < ${r}; i++) {
    for (int j = i; j < ${c}; j++) {
        System.out.print("*");
    }
    System.out.println();
}`,
      out: rows.join('\n'),
      why: `j starts at i each time, so row i prints ${c} - i stars: ${rows.map((x) => x.length).join(', ')}. print() stays on the line; println() ends it.` };
  });

  // 14. polymorphism via interface list
  G.push(() => {
    const items = Array.from({ length: R(2, 4) }, () => pick(['Dog', 'Cat', 'Cow']));
    const snd = { Dog: 'Woof', Cat: 'Meow', Cow: 'Moo' };
    return { t: 'Polymorphism', code:
`interface Animal { String sound(); }
class Dog implements Animal { public String sound() { return "Woof"; } }
class Cat implements Animal { public String sound() { return "Meow"; } }
class Cow implements Animal { public String sound() { return "Moo"; } }
// main:
Animal[] zoo = { ${items.map((x) => 'new ' + x + '()').join(', ')} };
for (Animal a : zoo) System.out.print(a.sound() + " ");`,
      out: items.map((x) => snd[x]).join(' '),
      why: 'Every element is declared as Animal, but each call runs the ACTUAL object\'s sound(). That\'s polymorphism. (Trailing space doesn\'t matter here.)' };
  });

  window.TRACE_GENS = G;

  // ---------- write-it exercises ----------
  // need: [label, regex]; regexes run on the code with comments stripped.
  window.WRITE_EX = [
    { id: 'w-try', t: 'Exceptions', q: 'Midterm-style: rewrite this so dividing by zero prints "Error: Division by zero is not allowed." and the program keeps going, then prints "Program continues...".\n\nint numerator = 10;\nint denominator = 0;\nint result = numerator / denominator;\nSystem.out.println("Result: " + result);',
      need: [['a try block', /\btry\s*\{/], ['catch ArithmeticException', /catch\s*\(\s*ArithmeticException\s+\w+\s*\)/], ['the division inside try', /try\s*\{[^}]*\/[^}]*\}/], ['the error message', /Division by zero/i], ['"Program continues" after the try-catch', /\}\s*[\s\S]*Program continues/]],
      ans: 'int numerator = 10;\nint denominator = 0;\ntry {\n    int result = numerator / denominator;\n    System.out.println("Result: " + result);\n} catch (ArithmeticException e) {\n    System.out.println("Error: Division by zero is not allowed.");\n}\nSystem.out.println("Program continues...");' },
    { id: 'w-throws', t: 'Exceptions', q: 'Write a method readConfig(String file) that does NOT handle the IOException itself (it declares it), and a main that calls it and catches it, printing "Could not read file".',
      need: [['throws IOException in the method header', /readConfig\s*\([^)]*\)\s*throws\s+IOException/], ['caller uses try', /\btry\s*\{[\s\S]*readConfig/], ['caller catches IOException', /catch\s*\(\s*IOException\s+\w+\s*\)/], ['the message', /Could not read file/]],
      ans: 'public static void readConfig(String file) throws IOException {\n    FileReader fr = new FileReader(file);   // may throw\n    // ...\n}\n\npublic static void main(String[] args) {\n    try {\n        readConfig("app.cfg");\n    } catch (IOException e) {\n        System.out.println("Could not read file");\n    }\n}' },
    { id: 'w-encap', t: 'Classes & encapsulation', q: 'Write a BankAccount class: a private double balance, a constructor that sets the starting balance, a getBalance() getter, and deposit(double amount) that only adds if amount > 0.',
      need: [['class BankAccount', /class\s+BankAccount/], ['private balance field', /private\s+double\s+balance/], ['constructor', /BankAccount\s*\(\s*double\s+\w+\s*\)\s*\{/], ['getter', /double\s+getBalance\s*\(\s*\)/], ['deposit checks amount > 0', /deposit\s*\(\s*double\s+\w+\s*\)\s*\{[\s\S]*if\s*\(\s*\w+\s*>\s*0/]],
      ans: 'public class BankAccount {\n    private double balance;\n\n    public BankAccount(double balance) {\n        this.balance = balance;\n    }\n    public double getBalance() {\n        return balance;\n    }\n    public void deposit(double amount) {\n        if (amount > 0) {\n            balance += amount;\n        }\n    }\n}' },
    { id: 'w-abstract', t: 'Abstract class & inheritance', q: 'Write an abstract class Shape with a protected String color, a constructor, and an abstract double area(). Then write Circle (radius) and Square (side) that extend it.',
      need: [['abstract class Shape', /abstract\s+class\s+Shape/], ['abstract area()', /abstract\s+double\s+area\s*\(\s*\)\s*;/], ['Circle extends Shape', /class\s+Circle\s+extends\s+Shape/], ['Square extends Shape', /class\s+Square\s+extends\s+Shape/], ['calls super(...) in a constructor', /super\s*\(/], ['area implemented', /double\s+area\s*\(\s*\)\s*\{/]],
      ans: 'public abstract class Shape {\n    protected String color;\n    public Shape(String color) { this.color = color; }\n    public abstract double area();\n}\n\npublic class Circle extends Shape {\n    private double radius;\n    public Circle(String color, double radius) {\n        super(color);\n        this.radius = radius;\n    }\n    public double area() { return Math.PI * radius * radius; }\n}\n\npublic class Square extends Shape {\n    private double side;\n    public Square(String color, double side) {\n        super(color);\n        this.side = side;\n    }\n    public double area() { return side * side; }\n}' },
    { id: 'w-interface', t: 'Interfaces & polymorphism', q: 'Write an interface Payable with double pay(). Make Employee (salary/12) and Contractor (hours * rate) implement it. Then in main, put one of each in a Payable[] and print each pay() in a loop.',
      need: [['interface Payable', /interface\s+Payable/], ['Employee implements Payable', /class\s+Employee\s+implements\s+Payable/], ['Contractor implements Payable', /class\s+Contractor\s+implements\s+Payable/], ['Payable[] array', /Payable\s*\[\s*\]/], ['loop calling pay()', /for\s*\([\s\S]*\)[\s\S]*\.pay\s*\(\s*\)/]],
      ans: 'interface Payable { double pay(); }\n\nclass Employee implements Payable {\n    private double salary;\n    Employee(double salary) { this.salary = salary; }\n    public double pay() { return salary / 12; }\n}\n\nclass Contractor implements Payable {\n    private double hours, rate;\n    Contractor(double hours, double rate) { this.hours = hours; this.rate = rate; }\n    public double pay() { return hours * rate; }\n}\n\n// main:\nPayable[] people = { new Employee(60000), new Contractor(40, 25) };\nfor (Payable p : people) {\n    System.out.println(p.pay());   // 5000.0 then 1000.0\n}' },
    { id: 'w-singleton', t: 'Singleton', q: 'Write a Logger Singleton: only one instance, reachable through getInstance(), with a log(String msg) method.',
      need: [['private static instance field', /private\s+static\s+Logger\s+\w+/], ['private constructor', /private\s+Logger\s*\(\s*\)/], ['static getInstance()', /static\s+Logger\s+getInstance\s*\(\s*\)/], ['null check (create once)', /if\s*\(\s*\w+\s*==\s*null\s*\)/], ['log method', /void\s+log\s*\(\s*String/]],
      ans: 'public class Logger {\n    private static Logger instance;\n    private Logger() {}\n    public static Logger getInstance() {\n        if (instance == null) {\n            instance = new Logger();\n        }\n        return instance;\n    }\n    public void log(String msg) {\n        System.out.println("[LOG] " + msg);\n    }\n}\n// use: Logger.getInstance().log("started");' },
    { id: 'w-composite', t: 'Composite', q: 'File system: write interface Item with int size(). File stores its own size. Folder holds a list of Items, has add(Item), and size() returns the total of everything inside (folders can contain folders).',
      need: [['interface Item with size()', /interface\s+Item[\s\S]*int\s+size\s*\(\s*\)/], ['File implements Item', /class\s+File\s+implements\s+Item/], ['Folder implements Item', /class\s+Folder\s+implements\s+Item/], ['Folder stores a list of Items', /List\s*<\s*Item\s*>/], ['add(Item)', /add\s*\(\s*Item\s+\w+\s*\)/], ['size() loops over children', /for\s*\(\s*Item\s+\w+\s*:/]],
      ans: 'interface Item { int size(); }                       // Component\n\nclass File implements Item {                         // Leaf\n    private int bytes;\n    File(int bytes) { this.bytes = bytes; }\n    public int size() { return bytes; }\n}\n\nclass Folder implements Item {                       // Composite\n    private List<Item> items = new ArrayList<>();\n    public void add(Item i) { items.add(i); }\n    public int size() {\n        int total = 0;\n        for (Item i : items) total += i.size();       // works for files AND folders\n        return total;\n    }\n}' },
    { id: 'w-decorator', t: 'Decorator', q: 'Write interface Coffee with double cost(). Espresso costs 3.0. Write an abstract CoffeeDecorator that wraps a Coffee, and Milk (+0.5) and Syrup (+0.75) decorators. Show how to make an espresso with milk and syrup.',
      need: [['interface Coffee', /interface\s+Coffee/], ['Espresso implements Coffee', /class\s+Espresso\s+implements\s+Coffee/], ['decorator holds a Coffee', /(protected|private)\s+Coffee\s+\w+/], ['decorator implements Coffee', /class\s+CoffeeDecorator\s+implements\s+Coffee/], ['Milk extends CoffeeDecorator', /class\s+Milk\s+extends\s+CoffeeDecorator/], ['stacked construction', /new\s+\w+\s*\(\s*new\s+\w+\s*\(\s*new\s+Espresso/]],
      ans: 'interface Coffee { double cost(); }\n\nclass Espresso implements Coffee {\n    public double cost() { return 3.0; }\n}\n\nabstract class CoffeeDecorator implements Coffee {\n    protected Coffee inner;\n    CoffeeDecorator(Coffee c) { inner = c; }\n}\n\nclass Milk extends CoffeeDecorator {\n    Milk(Coffee c) { super(c); }\n    public double cost() { return inner.cost() + 0.5; }\n}\n\nclass Syrup extends CoffeeDecorator {\n    Syrup(Coffee c) { super(c); }\n    public double cost() { return inner.cost() + 0.75; }\n}\n\nCoffee order = new Syrup(new Milk(new Espresso()));\nSystem.out.println(order.cost());   // 4.25' },
    { id: 'w-command', t: 'Command', q: 'Write a Command interface (execute, undo), a LightOn command that turns a Light on (undo turns it off), and a Remote that runs commands and keeps a Stack for undo().',
      need: [['Command interface with execute and undo', /interface\s+Command[\s\S]*execute\s*\(\s*\)[\s\S]*undo\s*\(\s*\)/], ['LightOn implements Command', /class\s+LightOn\s+implements\s+Command/], ['LightOn holds a Light (receiver)', /Light\s+\w+\s*;/], ['Remote keeps a Stack', /Stack\s*<\s*Command\s*>/], ['undo pops and undoes', /pop\s*\(\s*\)\s*\.\s*undo\s*\(\s*\)/]],
      ans: 'interface Command { void execute(); void undo(); }\n\nclass Light {\n    boolean on = false;\n    void turnOn()  { on = true; }\n    void turnOff() { on = false; }\n}\n\nclass LightOn implements Command {          // ConcreteCommand\n    private Light light;                     // Receiver\n    LightOn(Light l) { light = l; }\n    public void execute() { light.turnOn(); }\n    public void undo()    { light.turnOff(); }\n}\n\nclass Remote {                               // Invoker\n    private Stack<Command> history = new Stack<>();\n    void press(Command c) { c.execute(); history.push(c); }\n    void undo() { if (!history.isEmpty()) history.pop().undo(); }\n}' },
    { id: 'w-adapter', t: 'Adapter', q: 'Your app expects interface Temperature { double celsius(); }. A library gives class FahrenheitSensor { double readF(); }. Write the adapter.',
      need: [['adapter implements Temperature', /class\s+\w+\s+implements\s+Temperature/], ['holds a FahrenheitSensor', /FahrenheitSensor\s+\w+\s*;/], ['celsius() calls readF()', /celsius\s*\(\s*\)\s*\{[\s\S]*readF\s*\(\s*\)/], ['converts (F - 32) * 5 / 9', /-\s*32/]],
      ans: 'class SensorAdapter implements Temperature {     // Adapter\n    private FahrenheitSensor sensor;              // Adaptee\n    SensorAdapter(FahrenheitSensor s) { sensor = s; }\n    public double celsius() {\n        return (sensor.readF() - 32) * 5 / 9;     // translate the call\n    }\n}\n// client: Temperature t = new SensorAdapter(new FahrenheitSensor());' },
    { id: 'w-factory', t: 'Factory Method', q: 'Write a ShapeFactory with a method createShape(char code) that returns a Shape: \'C\' → new Circle(), \'S\' → new Square(), anything else throws IllegalArgumentException.',
      need: [['returns Shape', /Shape\s+createShape\s*\(\s*char\s+\w+\s*\)/], ['handles C', /'C'/], ['handles S', /'S'/], ['throws IllegalArgumentException', /throw\s+new\s+IllegalArgumentException/]],
      ans: 'class ShapeFactory {\n    public Shape createShape(char code) {\n        switch (code) {\n            case \'C\': return new Circle();\n            case \'S\': return new Square();\n            default: throw new IllegalArgumentException("Unknown shape: " + code);\n        }\n    }\n}\n// client never calls new Circle() directly:\nShape s = factory.createShape(\'C\');' },
    { id: 'w-junit', t: 'Unit testing (JUnit)', q: 'Write JUnit tests for int max(int[] a) that returns the largest value (and throws IllegalArgumentException on an empty array). Cover a normal case, all-negative numbers, a single element, and the empty-array exception.',
      need: [['@Test annotations', /@Test/], ['assertEquals used', /assertEquals\s*\(/], ['a negative-numbers case', /\{\s*-\d+/], ['a single-element case', /\{\s*-?\d+\s*\}/], ['tests the exception', /assertThrows\s*\(\s*IllegalArgumentException/]],
      ans: '@Test\nvoid normalCase() {\n    assertEquals(9, max(new int[]{3, 9, 2}));        // setup + call + assert\n}\n@Test\nvoid allNegative() {\n    assertEquals(-1, max(new int[]{-5, -1, -8}));    // catches "start max at 0" bug\n}\n@Test\nvoid singleElement() {\n    assertEquals(7, max(new int[]{7}));\n}\n@Test\nvoid emptyArrayThrows() {\n    assertThrows(IllegalArgumentException.class, () -> max(new int[]{}));\n}' }
  ];
}
