// Design pattern reference + code-spotting drills
window.PATTERNS = [
  // ---------- CREATIONAL ----------
  {n:"Factory Method", c:"Creational", slides:true,
   intent:"Define an interface for creating an object, but let subclasses decide which class to instantiate.",
   when:"You can't predict which exact class you'll need to create, or you want subclasses to choose what gets made.",
   spot:"A base class calls its own make/create methods (MakeRoom(), MakeWall()) instead of using new. Subclasses override those methods to return different products.",
   ex:"Lecture: Application (creator) has CreateDocument(); DrawingApplication overrides it to return a DrawingDocument. Maze version: MazeGame.CreateMaze() calls MakeRoom(), MakeWall(), MakeDoor(). BombedMazeGame overrides them to return RoomWithABomb and BombedWall. The CreateMaze logic never changes.",
   con:"You get a new subclass for every kind of product, so the class hierarchy can grow."},
  {n:"Abstract Factory", c:"Creational", slides:true,
   intent:"Provide an interface for creating families of related or dependent objects without specifying their concrete classes.",
   when:"You need a whole family of objects that must match each other (Dark theme buttons + Dark theme text fields).",
   spot:"A factory OBJECT is passed in as a parameter (CreateMaze(MazeFactory factory)) and has several make methods, one per product in the family.",
   ex:"Lecture: WidgetFactory with MacWidgetFactory and MSWidgetFactory, each making a matching Window, ScrollBar and Button. Maze version: MazeGame.CreateMaze(MazeFactory factory) uses factory.MakeRoom(), factory.MakeDoor()... Pass in EnchantedMazeFactory and every part is enchanted. Refactoring example: ThemeFactory with DarkThemeFactory and LightThemeFactory.",
   con:"Adding a brand new kind of product (a new MakeX method) means changing the factory interface and every concrete factory."},
  {n:"Builder", c:"Creational", slides:true,
   intent:"Separate the construction of a complex object from its representation, so the same construction process can create different representations.",
   when:"Building an object takes many steps, or you want the same step-by-step process to produce different results. Also fixes constructors with 8+ parameters.",
   spot:"A director calls a sequence of build steps on a builder object (builder.BuildRoom(1), worker.addFloor()...) and then asks for the result at the end (GetMaze(), getFinalConstruction()).",
   ex:"MazeGame (director) calls BuildMaze(), BuildRoom(1), BuildRoom(2), BuildDoor(1,2), then GetMaze(). StandardMazeBuilder does the actual work. The review slide's ConstructionApp + ConstructionWorker code is also Builder. Refactoring example: ReportBuilder with setTitle(), addSection().",
   con:"More classes (a builder per representation). Overkill for simple objects."},
  {n:"Prototype", c:"Creational", slides:false,
   intent:"Create new objects by copying (cloning) an existing prototype object.",
   when:"Creating an object from scratch is expensive, or you want copies of a preconfigured object.",
   spot:"A clone() / copy() method, with new objects made by cloning instead of new.",
   ex:"Not in the slides you sent.",
   con:"Deep copying objects with references to other objects can be tricky."},
  {n:"Singleton", c:"Creational", slides:true,
   intent:"Ensure a class has only one instance and provide a global point of access to it.",
   when:"Exactly one instance should exist and be reachable from everywhere (config manager, logger, one shared factory).",
   spot:"A private/protected constructor, a static field holding the only instance, and a static instance() / getInstance() method that creates it only if it's null.",
   ex:"MazeFactory.instance(): if uniqueInstance == null, create it (maybe a BombedMazeFactory based on config), then return it. The constructor is protected.",
   con:"It's basically global state: hidden dependencies, harder to unit test, issues with multithreading."},
  // ---------- STRUCTURAL ----------
  {n:"Adapter", c:"Structural", slides:true,
   intent:"Convert the interface of a class into another interface clients expect. Adapter lets classes work together that couldn't otherwise because of incompatible interfaces.",
   when:"You want to use an existing class but its interface doesn't match what you need.",
   spot:"A class implements the interface the client wants (Target) and, inside, holds or extends the old class (Adaptee) and translates each call.",
   ex:"DrawingEditor (client) works with Shape (target). TextShape (adapter) wraps TextView (adaptee) so text can be used as a Shape.",
   con:"Adds an extra layer of indirection. Lots of adapters can make code harder to follow."},
  {n:"Bridge", c:"Structural", slides:true,
   intent:"Decouple an abstraction from its implementation so that the two can vary independently.",
   when:"You'd otherwise get a class explosion (IconWindow-Mac, IconWindow-MS, DialogWindow-Mac...), or you want to swap implementations without affecting clients.",
   spot:"Two separate hierarchies. The abstraction class holds a reference to an implementor object and forwards work to it.",
   ex:"Window (abstraction) holds a WindowImp. IconWindow and DialogWindow extend Window. MacWindowImp and MSWindowImp implement WindowImp. Any window type works with any platform.",
   con:"More complex up front: two hierarchies instead of one."},
  {n:"Composite", c:"Structural", slides:true,
   intent:"Compose objects into tree structures to represent part-whole hierarchies. Composite lets clients treat individual objects and compositions of objects uniformly.",
   when:"You have a part-whole tree and want the client to not care whether it's handling one item or a group.",
   spot:"The container class implements the SAME interface as its children, holds a list of that interface, has add/remove, and its method loops calling the same method on each child.",
   ex:"Graphic with Leaf classes (Rectangle, Line, Text) and Composite Picture. In-Class Exercise 6: Article implements ArticleComponent, holds an ArrayList<ArticleComponent>, and display() loops calling display() on each Paragraph/Picture.",
   con:"Makes the design overly general. It's hard to restrict which kinds of components a composite can contain."},
  {n:"Decorator", c:"Structural", slides:true,
   intent:"Attach additional responsibilities to an object dynamically by placing it inside wrapper objects. A flexible alternative to subclassing for extending functionality.",
   when:"You want to add (and possibly remove) responsibilities to individual objects at run-time without affecting other objects, or subclassing would cause a subclass explosion for every combination.",
   spot:"A wrapper class implements the same interface as the thing it wraps, holds a reference to it, calls through to it and adds something before/after. Wrappers stack: new Border(new Scroll(new TextView())).",
   ex:"Lecture: TextView (concrete component) wrapped in ScrollDecorator and BorderDecorator, both VisualComponents. The 'bad solution' was making a subclass for every combination (BorderedScrollableTextView...). Java I/O streams work the same way.",
   con:"Lots of small similar-looking objects. Order of wrapping matters and can be confusing to debug."},
  {n:"Facade", c:"Structural", slides:false,
   intent:"Provide a single simplified interface to a complex subsystem.",
   when:"A subsystem has lots of classes and clients only need a simple entry point.",
   spot:"One class with a few high-level methods that internally call many subsystem classes.",
   ex:"Not in the slides you sent. Example: a Compiler class with compile() that hides Scanner, Parser, CodeGenerator.",
   con:"The facade can become a 'god object' that knows too much."},
  {n:"Flyweight", c:"Structural", slides:false,
   intent:"Use sharing to support large numbers of fine-grained objects efficiently.",
   when:"You have huge numbers of tiny objects with mostly shared state (characters in a document).",
   spot:"A factory that returns cached shared objects instead of making new ones each time.",
   ex:"Not in the slides you sent.",
   con:"More complex code and shared state must be immutable."},
  {n:"Proxy", c:"Structural", slides:true,
   intent:"Provide a surrogate or placeholder for another object to control access to it.",
   when:"You need a smarter reference than a plain pointer. 4 kinds from lecture: remote proxy (local stand-in for an object elsewhere), virtual proxy (creates expensive objects on demand), protection proxy (controls access), smart reference (does extra work when the object is accessed).",
   spot:"A class with the same interface as the real object, holding a reference to it, that only creates it or calls it when needed or allowed.",
   ex:"Lecture: ImageProxy (proxy) for Image (real subject), both Graphics. The document shows a placeholder and only loads the real Image from disk when draw() is first called.",
   con:"Adds a layer, which can slow responses."},
  // ---------- BEHAVIORAL ----------
  {n:"Chain of Responsibility", c:"Behavioral", slides:true,
   intent:"Avoid coupling the sender of a request to its receiver by giving more than one object a chance to handle the request. Chain the receiving objects and pass the request along the chain until an object handles it.",
   when:"More than one object might handle a request and you don't know which one ahead of time, or the set of handlers should be set up dynamically.",
   spot:"Each handler holds a 'successor' / 'next' reference. handle() does the work if it can, otherwise calls successor.handle().",
   ex:"Context help: HelpHandler, with PrintButton passing the help request to PrintDialog, then to Application, until someone can handle it.",
   con:"No guarantee the request is handled. Harder to debug which handler did what."},
  {n:"Command", c:"Behavioral", slides:true,
   intent:"Encapsulate a request as an object, letting you parameterize clients with different requests, queue or log requests, and support undoable operations.",
   when:"You need undo, queuing, logging requests, or to replace callbacks with objects.",
   spot:"A Command interface with execute() (and often unexecute()/undo()). Concrete commands store a receiver and call it. An invoker (MenuItem, button) just calls execute().",
   ex:"MenuItem (invoker) holds a Command. PasteCommand stores a Document (receiver) and execute() calls document.paste(). OpenCommand works on Application.",
   con:"A new class for every action, so lots of classes."},
  {n:"Interpreter", c:"Behavioral", slides:false,
   intent:"Given a language, define a representation for its grammar and an interpreter that uses it to interpret sentences.",
   when:"You have a simple language/grammar to evaluate (regex, simple expressions).",
   spot:"One class per grammar rule, each with interpret(context), arranged as a tree.",
   ex:"Not in the slides you sent.",
   con:"Hard to maintain for complex grammars."},
  {n:"Iterator", c:"Behavioral", slides:true,
   intent:"Provide a way to access the elements of an aggregate object sequentially without exposing its underlying representation.",
   when:"You want to traverse a collection without knowing if it's an array, list or tree, or you want one uniform way to traverse different structures.",
   spot:"hasNext()/next() (or First/Next/IsDone/CurrentItem). The collection has a createIterator() method. The iterator keeps track of the current position.",
   ex:"A List and a SkipList both return an Iterator, so client code loops the same way for both. Lecture also says Iterator is often used with Composite, and polymorphic iterators use Factory Method.",
   con:"Overkill for simple collections. Modifying the collection while iterating can break things."},
  {n:"Mediator", c:"Behavioral", slides:true,
   intent:"Define an object that encapsulates how a set of objects interact. Mediator promotes loose coupling by keeping objects from referring to each other explicitly.",
   when:"Lots of objects talk to each other in messy, tangled ways (many-to-many) and you want a central hub.",
   spot:"Colleague objects only hold a reference to the mediator and call mediator.changed(this). The mediator knows all colleagues and decides what to update.",
   ex:"FontDialogDirector (mediator) coordinates a ListBox and EntryField in a dialog: selecting a font in the list updates the entry field, through the director.",
   con:"The mediator itself can become huge and complex (a god object)."},
  {n:"Memento", c:"Behavioral", slides:false,
   intent:"Capture and externalize an object's internal state so it can be restored later, without breaking encapsulation.",
   when:"Save points / undo by restoring a snapshot.",
   spot:"createMemento() / restore(memento), with a caretaker storing snapshots.",
   ex:"Not in the slides you sent.",
   con:"Snapshots can use a lot of memory."},
  {n:"Observer", c:"Behavioral", slides:false,
   intent:"Define a one-to-many dependency so that when one object changes state, all its dependents are notified and updated automatically.",
   when:"Lecture 11-2: 'Tell several objects that the state of some other object has changed.'",
   spot:"A subject with attach()/detach() and notify() that loops calling update() on a list of observers.",
   ex:"Mentioned as a design problem in 11-2. Classic example: one spreadsheet data object with a table view, bar chart and pie chart that all update when the data changes (also what MVC's 'change notification' arrow does).",
   con:"Observers get notified in no guaranteed order, and lots of updates can cause performance issues."},
  {n:"State", c:"Behavioral", slides:false,
   intent:"Allow an object to change its behaviour when its internal state changes, as if it changed its class.",
   when:"Behaviour depends on state and you have big if/switch blocks on state.",
   spot:"A context object holds a State object and delegates to it. State classes swap the context's state.",
   ex:"Not in the slides you sent. Example: TCPConnection with Established, Listen, Closed states.",
   con:"Many small state classes."},
  {n:"Strategy", c:"Behavioral", slides:false,
   intent:"Define a family of algorithms, encapsulate each one, and make them interchangeable.",
   when:"You want to swap algorithms at run-time (different sort methods, payment methods).",
   spot:"A context holds a Strategy interface field with a setStrategy() and calls strategy.execute().",
   ex:"Not in the slides you sent.",
   con:"Clients must know the strategies to pick one. More classes."},
  {n:"Template Method", c:"Behavioral", slides:false,
   intent:"Define the skeleton of an algorithm in a method, deferring some steps to subclasses.",
   when:"Several classes share the same overall algorithm but differ in some steps.",
   spot:"An abstract class with a final method that calls abstract step methods, which subclasses fill in.",
   ex:"Not in the slides you sent.",
   con:"Inheritance-based, so less flexible. Subclasses are tied to the skeleton."},
  {n:"Visitor", c:"Behavioral", slides:true,
   intent:"Represent an operation to be performed on the elements of an object structure. Visitor lets you define a new operation without changing the classes of the elements on which it operates.",
   when:"The element classes rarely change, but you often add new operations over them, and you don't want to 'pollute' those classes with lots of unrelated operations.",
   spot:"Elements have accept(Visitor v) which calls v.visitX(this). A Visitor interface has one visit method per element class.",
   ex:"Compiler syntax tree: AssignmentNode, VariableRefNode with accept(). TypeCheckingVisitor and CodeGeneratingVisitor add operations without touching the node classes. Slido: drawing app where shapes rarely change but you keep adding operations (area, export to JSON/XML).",
   con:"Adding a NEW element class is painful: every visitor needs a new visit method."}
];

// "Which pattern is this code?" drills
window.SPOT = [
  {code:`class ConstructionApp {
  Construction createConstruction(ConstructionWorker worker) {
    worker.initConstruction();
    worker.addFloor();
    worker.addRoom();
    worker.addWall();
    worker.addRoom();
    return worker.getFinalConstruction();
  }
}`, a:"Builder", why:"A director (ConstructionApp) runs a sequence of build steps on a builder (worker), then asks for the finished product. This is the exact code from the final review slide."},
  {code:`class MazeGame {
  Maze createMaze() {
    Maze aMaze = makeMaze();
    Room r1 = makeRoom(1);
    Room r2 = makeRoom(2);
    Door d = makeDoor(r1, r2);
    ...
  }
  Room makeRoom(int n) { return new Room(n); }
}
class BombedMazeGame extends MazeGame {
  Room makeRoom(int n) { return new RoomWithABomb(n); }
}`, a:"Factory Method", why:"The creation happens in overridable methods of the class itself. The SUBCLASS decides what gets created. No factory object is passed in."},
  {code:`class MazeGame {
  Maze createMaze(MazeFactory factory) {
    Maze aMaze = factory.makeMaze();
    Room r1 = factory.makeRoom(1);
    Door d = factory.makeDoor(r1, r2);
    ...
  }
}
class EnchantedMazeFactory extends MazeFactory { ... }`, a:"Abstract Factory", why:"A factory OBJECT is passed in and makes a whole matching family (maze, rooms, doors, walls). The slide's key line: unlike Factory Method, the factory object is passed in rather than being part of the class hierarchy."},
  {code:`class MazeFactory {
  private static MazeFactory uniqueInstance = null;
  protected MazeFactory() {}
  static MazeFactory instance() {
    if (uniqueInstance == null)
      uniqueInstance = new MazeFactory();
    return uniqueInstance;
  }
}`, a:"Singleton", why:"Protected/private constructor + static instance field + static instance() that only creates it once."},
  {code:`public class Article implements ArticleComponent {
  private ArrayList<ArticleComponent> parts = new ArrayList<>();
  public void addComponent(ArticleComponent c) { parts.add(c); }
  public void removeComponent(ArticleComponent c) { parts.remove(c); }
  public void display() {
    for (ArticleComponent c : parts) c.display();
  }
}`, a:"Composite", why:"The container implements the same interface as its children, stores a list of them, and forwards display() to each one. This is In-Class Exercise 6."},
  {code:`class TextShape implements Shape {
  private TextView text;
  TextShape(TextView t) { text = t; }
  public BoundingBox boundingBox() {
    return convert(text.getExtent());
  }
}`, a:"Adapter", why:"TextShape makes an existing class (TextView) fit the Shape interface the client expects, by translating calls."},
  {code:`abstract class Window {
  protected WindowImp imp;
  Window(WindowImp imp) { this.imp = imp; }
  void drawRect() { imp.devDrawLine(...); }
}
class IconWindow extends Window { ... }
interface WindowImp { void devDrawLine(...); }
class MacWindowImp implements WindowImp { ... }`, a:"Bridge", why:"Two separate hierarchies (Window types and platform implementations), joined by a reference so each can vary independently."},
  {code:`abstract class HelpHandler {
  protected HelpHandler successor;
  void handleHelp() {
    if (successor != null) successor.handleHelp();
  }
}
class PrintButton extends HelpHandler {
  void handleHelp() {
    if (hasHelp()) showHelp();
    else super.handleHelp();
  }
}`, a:"Chain of Responsibility", why:"Each handler either handles the request or passes it to its successor."},
  {code:`interface Command { void execute(); }
class PasteCommand implements Command {
  private Document doc;
  PasteCommand(Document d) { doc = d; }
  public void execute() { doc.paste(); }
}
class MenuItem {
  private Command command;
  void clicked() { command.execute(); }
}`, a:"Command", why:"The request (paste) is wrapped in an object with execute(). The invoker (MenuItem) doesn't know what it does."},
  {code:`class FontDialogDirector {
  private ListBox fontList;
  private EntryField fontName;
  void widgetChanged(Widget w) {
    if (w == fontList) fontName.setText(fontList.getSelection());
  }
}
class ListBox {
  private FontDialogDirector director;
  void select() { director.widgetChanged(this); }
}`, a:"Mediator", why:"Widgets don't talk to each other. They tell the director, and the director coordinates everyone."},
  {code:`interface NodeVisitor {
  void visitAssignment(AssignmentNode n);
  void visitVariableRef(VariableRefNode n);
}
class AssignmentNode extends Node {
  void accept(NodeVisitor v) { v.visitAssignment(this); }
}
class TypeCheckingVisitor implements NodeVisitor { ... }`, a:"Visitor", why:"accept(visitor) + one visit method per element class. New operations = new visitor class, no change to the nodes."},
  {code:`Iterator<Employee> it = employees.createIterator();
while (it.hasNext()) {
  Employee e = it.next();
  e.print();
}`, a:"Iterator", why:"Walks the collection one by one without knowing if it's a list, array or skip list."},
  {code:`interface Coffee { double cost(); }
class MilkDecorator implements Coffee {
  private Coffee inner;
  MilkDecorator(Coffee c) { inner = c; }
  public double cost() { return inner.cost() + 0.5; }
}
Coffee c = new MilkDecorator(new SugarDecorator(new Espresso()));`, a:"Decorator", why:"Wrapper with the same interface that adds behaviour on top, and wrappers can be stacked at run-time."},
  {code:`class ImageProxy implements Graphic {
  private Image image;  // null until needed
  private String file;
  public void draw() {
    if (image == null) image = new Image(file); // load from disk now
    image.draw();
  }
}`, a:"Proxy", why:"Stands in for the real object, same interface, and controls access (here, delays the expensive load)."},
  {code:`class Spreadsheet {
  private List<Chart> charts = new ArrayList<>();
  void attach(Chart c) { charts.add(c); }
  void setCell(int r, int c, double v) {
    ...
    for (Chart ch : charts) ch.update();
  }
}`, a:"Observer", why:"One subject keeps a list of dependents and notifies all of them when its state changes."},
  {code:`class Character {
  private Weapon weapon = new Fists();
  void setWeapon(Weapon w) { weapon = w; }
  void attack() { weapon.hit(); }
}
interface Weapon { void hit(); }
class Sword implements Weapon { public void hit() { ... } }
class Bow   implements Weapon { public void hit() { ... } }`, a:"Strategy", why:"The context holds an interface-typed algorithm object and swaps it with a setter at run time. (Extra, from older offerings.)"},
  {code:`class EnemySpawner implements Spawner {
  public Enemy spawn() {
    double k = Math.random();
    if (k < 0.7) return new Grunt();
    if (k < 0.95) return new Captain();
    return new Dragon();
  }
}
// game code only ever calls spawner.spawn()`, a:"Factory Method", why:"Creation is hidden behind a create/spawn method that returns the abstract type; a different Spawner subclass can make different enemies. (Extra, older-offering style.)"},
  {code:`class PizzaTopping implements Pizza {
  protected Pizza base;
  PizzaTopping(Pizza p) { base = p; }
  public double price() { return base.price(); }
}
class Olives extends PizzaTopping {
  Olives(Pizza p) { super(p); }
  public double price() { return base.price() + 1.25; }
}
Pizza p = new Olives(new Cheese(new PlainPizza()));`, a:"Decorator", why:"Wrappers with the same interface that add to the result, stacked at run time. (Extra, older-offering style.)"},
  {code:`class SmartRemote {
  private Stack<Command> history = new Stack<>();
  void press(Command c) { c.execute(); history.push(c); }
  void undo() { if (!history.isEmpty()) history.pop().undo(); }
}
class LightOn implements Command {
  private Light light;
  LightOn(Light l) { light = l; }
  public void execute() { light.on(); }
  public void undo()    { light.off(); }
}`, a:"Command", why:"Requests are objects with execute/undo; the remote (invoker) keeps a history stack for undo. (Extra, older-offering style.)"},
  {code:`class ModeratedChat implements ChatServer {
  private ChatServer real;
  private User user;
  public void ban(String name) {
    if (!user.isAdmin()) { System.out.println("Not allowed"); return; }
    real.ban(name);
  }
}`, a:"Proxy", why:"Same interface as the real server, holds it, and checks permissions before forwarding: a protection proxy. (Extra, older-offering style.)"},
];
