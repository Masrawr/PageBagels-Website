/* Authoritative manual transcription of the four supplied historical photographs.
 * No historical prices are imported. A pipe separates explicitly listed ingredients.
 * Names such as “with ...” and printed spelling are intentionally retained.
 * Draft option assignments are evidence-based, but still require owner approval.
 */
const products = [];
const categories = [];
const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function category(id, name) { categories.push({ id, name, sort_order: categories.length, published: false }); }
function add(source, category_id, number, name, description = '', ingredients = '', issues = [], variants = []) {
  const id = `${category_id}-${number || slug(name)}`;
  products.push({ id, source_id: `photo-${source}`, source_locator: number ? `Printed item ${number}` : name,
    category_id, name, description, ingredients: ingredients ? ingredients.split('|') : [],
    issues, variants, base_price_cents: null, published: false, available: false, review_status: 'pending', option_groups: [] });
  return products.at(-1);
}
function variant(name, fields = {}) {
  return { name, price_cents: null, unit: 'each', min_quantity: 1, max_quantity: null,
    quantity_step: 1, serves_min: null, serves_max: null, portion_count: null, ...fields };
}
const sizes = (...names) => names.map(name => variant(name, { unit: 'tray', min_quantity: null }));
const group = (name, kind, choices, min = 0, max = 1) => ({ name, kind, min_selections: min, max_selections: max,
  choices: choices.map(name => ({ name, additional_price_cents: null })) });
const breakfastBread = () => group('Bread', 'bread', ['Roll', 'Bagel', 'Croissant'], 1);
const breakfastExtras = () => [group('Add cheese', 'cheese', ['Swiss', 'American', 'Mozzarella']),
  group('Extras', 'extra', ['Potatoes', 'Bacon', 'Turkey Bacon', 'Sausage', 'Turkey Sausage', 'Turkey', 'Ham'], 0, 7)];

category('egg-sandwiches', 'Breakfast · Egg Sandwiches');
add(4, 'egg-sandwiches', 'two-egg', 'Two Egg - Any Style', 'All served on rolls or bagels. Croissant extra.', 'Eggs', ['Egg preparation choices are not enumerated. Owner must define supported styles.']).option_groups = [breakfastBread(), ...breakfastExtras()];
add(4, 'egg-sandwiches', 'eggs-toast', 'Two Eggs with Bacon, Homefries, and Toast', '', 'Eggs|Bacon|Homefries|Toast');
add(4, 'egg-sandwiches', '1', 'Egg Whites', '', 'Egg Whites').option_groups = [breakfastBread(), ...breakfastExtras()];
add(4, 'egg-sandwiches', '2', 'Bacon, Egg, Pepper Jack, Avocado, Jalapeno, Hot Sauce Burrito', '', 'Bacon|Egg|Pepper Jack|Avocado|Jalapeno|Hot Sauce');
add(4, 'egg-sandwiches', '3', 'Grilled Chicken, Egg Whites, Spinach, Feta, Onion Wrap', '', 'Grilled Chicken|Egg Whites|Spinach|Feta|Onion');
add(4, 'egg-sandwiches', '4', 'Hand Sliced Nova Lox on An Everything Bagel', 'with Cream Cheese, Red Onions, Tomato, and Capers.', 'Hand Sliced Nova Lox|Everything Bagel|Cream Cheese|Red Onions|Tomato|Capers');
add(4, 'egg-sandwiches', '5', 'Potato, Egg, Grated Cheese, Mozzarella', '', 'Potato|Egg|Grated Cheese|Mozzarella').option_groups = [breakfastBread()];
add(4, 'egg-sandwiches', '6', 'Tomato, Egg Whites, L/F/ Swiss, Spinach and Tomato', '', 'Tomato|Egg Whites|L/F/ Swiss|Spinach', ['Tomato appears twice in the printed name. L/F/ Swiss abbreviation requires confirmation.']).option_groups = [breakfastBread()];
category('omelets', 'Breakfast · Omelets');
[
 ['7','Western','Ham|Peppers|Onions|Cheddar'],
 ['8','Bacon and Cheese','Bacon|Cheddar'],
 ['9','Swiss','Sautéed Mushroom|Onion|Swiss'],
 ['10','Greek','Baby Spinach|Tomato|Feta'],
 ['11','Turkey Club','Turkey|Bacon|Swiss|Tomato'],
 ['12','Irish','Corned Beef|Swiss|Potato|Onions'],
 ['13','Garden','Spinach|Peppers|Onion|Mushroom|Zucchini'],
 ['14','Potato and Egg','Potato|Onion|Grated Romano Cheese'],
 ['15','Protein','Grilled Chicken|Turkey|Egg Whites|Baby Spinach|Scallion'],
 ['16','Italian','Salami|Romano|Roasted Pepper|Baby Spinach|Fresh Mozzarella']
].forEach(([n,name,i]) => {
  const p = add(4, 'omelets', n, name, `${i.replaceAll('|', ', ')}. All Omelets made with three eggs and served with homefries. Egg whites extra.`, i + '|Homefries');
  if (!p.ingredients.includes('Egg Whites')) p.ingredients.unshift('Eggs');
  p.option_groups = p.ingredients.includes('Egg Whites') ? [] : [group('Egg whites substitution', 'preparation', ['Egg Whites'])];
});
category('breakfast-platters', 'Breakfast Platters');
add(4,'breakfast-platters','17','Monte Cristo','Thick Cut French Toast with Smoked Ham, Roasted Turkey, with melted Swiss sandwiched between. Topped with 2 Fried Eggs.', 'Thick Cut French Toast|Smoked Ham|Roasted Turkey|Swiss|Fried Eggs');
add(4,'breakfast-platters','18','Hungryman','2 Pancakes, 2pc Sausage, 2pc Bacon, Ham, 2 Eggs and Homefries.', 'Pancakes|Sausage|Bacon|Ham|Eggs|Homefries');
add(4,'breakfast-platters','19','Stuffed French Toast','Thick Cut French Toast stuffed with Blueberry, Strawberry, Nutella or Apple Cinnamon Cream Cheese.', 'Thick Cut French Toast').option_groups = [group('Filling', 'filling', ['Blueberry','Strawberry','Nutella','Apple Cinnamon Cream Cheese'],1)];
category('pancakes','Breakfast · Pancakes');
add(4,'pancakes','20','Short Stack','Fresh Buckwheat Pancakes served with Maple Syrup.', 'Fresh Buckwheat Pancakes|Maple Syrup',[],[variant('Short Stack (2)', {portion_count:2})]).option_groups = [group('Chocolate Chip or Blueberry add', 'topping', ['Chocolate Chip','Blueberry'])];
add(4,'pancakes','21','Full Stack','Fresh Buckwheat Pancakes served with Maple Syrup.', 'Fresh Buckwheat Pancakes|Maple Syrup',[],[variant('Full Stack (4)', {portion_count:4})]).option_groups = [group('Chocolate Chip or Blueberry add', 'topping', ['Chocolate Chip','Blueberry'])];
add(4,'pancakes','23','Deluxe Pancakes or French Toast Breakfast','Served with Ham, Bacon, or Sausage, and 2 Eggs any style.', 'Eggs',['Egg preparation choices are not enumerated.']).option_groups = [group('Breakfast base','preparation',['Pancakes','French Toast'],1),group('Meat','extra',['Ham','Bacon','Sausage'],1)];

category('rolls-wraps-heros','Rolls, Wraps & Heros');
const sandwichRows = [
 ['24','Prosciutto','Fresh Mozzarella, Baby Spinach','Prosciutto|Fresh Mozzarella|Baby Spinach'],
 ['25','Eggplant','Grilled Zucchini, Roasted Peppers','Eggplant|Grilled Zucchini|Roasted Peppers'],
 ['26','with Prosciutto','Fresh Mozzarella, Sun Dried Tomato, Baby Spinach','Prosciutto|Fresh Mozzarella|Sun Dried Tomato|Baby Spinach'],
 ['27','With Portobello','Fresh Mozzarella, Baby Spinach, Fresh Mozzarella','Portobello|Fresh Mozzarella|Baby Spinach'],
 ['28','Basil Pesto','Fresh Mozzarella, Baby Spinach, Fresh Mozzarella','Basil Pesto|Fresh Mozzarella|Baby Spinach'],
 ['29','Grilled Chicken','Mozzarella, Pesto, Baby Spinach, Chipotle Mayo','Grilled Chicken|Mozzarella|Pesto|Baby Spinach|Chipotle Mayo'],
 ['30','with Fresh Mozzarella','Roasted Peppers, Tomato, Chipotle Mayo','Grilled Chicken|Fresh Mozzarella|Roasted Peppers|Tomato|Chipotle Mayo'],
 ['31','with Portobello','Roasted Peppers, Baby Spinach, Balsamic Glaze','Grilled Chicken|Portobello|Roasted Peppers|Baby Spinach|Balsamic Glaze'],
 ['32','With Broccoli Rabe','Fresh Mozzarella','Grilled Chicken|Broccoli Rabe|Fresh Mozzarella'],
 ['33','Fried Chicken','Smoked Ham, Melted Swiss, Honey Dijon, Lettuce & Tomato','Fried Chicken|Smoked Ham|Swiss|Honey Dijon|Lettuce|Tomato'],
 ['34','with BBQ Sauce','Cheddar, Bacon, Ranch Dressing','Fried Chicken|BBQ Sauce|Cheddar|Bacon|Ranch Dressing'],
 ['35','with Fresh Mozzarella','Roasted Peppers, Lettuce, Tomato, Balsamic Glaze','Fried Chicken|Fresh Mozzarella|Roasted Peppers|Lettuce|Tomato|Balsamic Glaze'],
 ['36','Buffalo Chicken','Chicken Caesar with Romaine, Parmesan, Caesar Dressing','Buffalo Chicken|Romaine|Parmesan|Caesar Dressing'],
 ['37','Grilled Chicken','with Romaine Lettuce & Tomato','Grilled Chicken|Romaine Lettuce|Tomato'],
 ['38','Chicken, Meatball, or Eggplant Parmigiana','',''],
 ['39','Roast Beef','with Caramelized Onion, Muenster, Russian Dressing, Salt & Pepper','Roast Beef|Caramelized Onion|Muenster|Russian Dressing|Salt|Pepper'],
 ['40','with Fresh Mozzarella','Basil, Caramelized Onions, American Cheese','Roast Beef|Fresh Mozzarella|Basil|Caramelized Onions|American Cheese'],
 ['41','Philly Cheese Steak','Grilled Onion, Green Peppers','Philly Cheese Steak|Grilled Onion|Green Peppers'],
 ['42','Roasted Turkey','Bacon, Cheddar, Dijon, Cranberries, Lettuce, Tomato, Mayo','Roasted Turkey|Bacon|Cheddar|Dijon|Cranberries|Lettuce|Tomato|Mayo'],
 ['43','Boars Head Honey Turkey','Lettuce, Tomato, Cucumber, Honey Mustard','Boars Head Honey Turkey|Lettuce|Tomato|Cucumber|Honey Mustard'],
 ['44','Smoked Ham','Swiss, Pepper Jack, Jalapeno, Lettuce, Roasted Pepper Mayo','Smoked Ham|Swiss|Pepper Jack|Jalapeno|Lettuce|Roasted Pepper Mayo'],
 ['45','Reuben','Pastrami or Corned Beef, Melted Swiss, Sauerkraut, Dijon Mustard or Russian','Swiss|Sauerkraut'],
 ['46','Ham, Turkey','Melted Swiss, Lettuce, Tomato, Honey Dijon','Ham|Turkey|Swiss|Lettuce|Tomato|Honey Dijon'],
 ['47','Grilled Ham','Melted American or Cheddar Cheese','Grilled Ham']
];
sandwichRows.forEach(([n,name,d,i]) => {
  const section = +n>=39 ? 'Roast Beef' : +n>=33 ? 'Fried Chicken' : +n>=29 ? 'Grilled Chicken' : +n>=25 ? 'Fried Eggplant' : null;
  const issues = [];
  if (['26','27','28'].includes(n)) issues.push('Under Fried Eggplant heading; confirm whether eggplant is included in this numbered combination.');
  if (['27','28'].includes(n)) issues.push('Fresh Mozzarella is printed twice; stored once as a removable ingredient.');
  if (n==='36') issues.push('Printed wording combines Buffalo Chicken and Chicken Caesar; confirm product name and preparation.');
  if (n==='37') issues.push('Grilled Chicken is printed under Fried Chicken heading.');
  const p=add(3,'rolls-wraps-heros',n,name,d,i,issues);
  p.source_locator += section ? `; ${section} subheading` : '';
  p.option_groups=[group('Bread','bread',['Roll','Wrap','Hero'],1)];
  if(n==='38') p.option_groups.push(group('Parmigiana choice','preparation',['Chicken','Meatball','Eggplant'],1));
  if(n==='45') p.option_groups.push(group('Meat','extra',['Pastrami','Corned Beef'],1),group('Dressing','sauce',['Dijon Mustard','Russian'],1));
  if(n==='47') p.option_groups.push(group('Cheese','cheese',['American','Cheddar'],1));
});
category('salads','Salads');
add(3,'salads','48','Caesar Salad','Romaine Lettuce, Croutons, Parmesan, Grilled Chicken', 'Romaine Lettuce|Croutons|Parmesan|Grilled Chicken',[],sizes('Small','Large'));
add(3,'salads','49a','Grilled Buffalo Chicken Salad','Romaine Lettuce, Tomatoes, Carrots, Cucumber', 'Grilled Buffalo Chicken|Romaine Lettuce|Tomatoes|Carrots|Cucumber',['The photo shows another row numbered 49 below this entry.'],sizes('Small','Large'));
add(3,'salads','49b','Grilled Chicken, Romaine, Onions, Grilled Chicken with Buffalo Sauce, Corn','', 'Grilled Chicken|Romaine|Onions|Buffalo Sauce|Corn',['Second printed 49. Product name and repeated chicken wording need owner review.'],sizes('Small','Large'));
add(3,'salads','50','Garden Salad','Romaine, Tomatoes, Cucumbers, Red Onions, Black Olives, Croutons', 'Romaine|Tomatoes|Cucumbers|Red Onions|Black Olives|Croutons',['Continuation lists grilled chicken and fried or grilled chicken with Ham, Turkey, Swiss and American Cheese. Confirm which salad each addition belongs to.'],sizes('Small','Large'));
add(3,'salads','51','with Grilled Chicken','', 'Grilled Chicken',['Cropped/indented continuation. Parent salad and whether standalone are unclear.'],sizes('Small','Large'));
add(3,'salads','52','with Fried or Grilled Chicken','with Ham, Turkey, Swiss, and American Cheese', 'Ham|Turkey|Swiss|American Cheese',['Bottom of photo is cropped. Parent salad and any continuation need review.'],sizes('Small','Large')).option_groups=[group('Chicken','preparation',['Fried Chicken','Grilled Chicken'],1)];

category('catering-appetizers','Catering · Appetizers');
['Rice Balls','Potato Croquettes','Stuffed Mushrooms','Mozzarella Carrozza','Fried Zucchini/ Cauliflower','Balsamic Grilled Vegetables','Baked Clams','Fried Shrimp Parmigiana','Chicken Fingers','Buffalo Wings','Fresh Mozzarella & Tomato Platter','Cold Antipasto Platter','Imported Cheese Platter','Crudite Platter','Fresh Fruit Platter','Hummus Platter with Fresh Vegetables and Grilled Pita'].forEach(name => {
  const portions = name==='Baked Clams' ? [variant('Dozen',{unit:'dozen',portion_count:12,min_quantity:null})] : sizes('Small','Large');
  if(name==='Buffalo Wings') portions.splice(1,0,...sizes('Medium'));
  add(2,'catering-appetizers',null,name,'','',['Serving counts and minimum tray quantities are not listed. Confirm before ordering.', ...(name==='Fried Zucchini/ Cauliflower' ? ['Slash may indicate a choice or a combined dish.'] : [])],portions);
});
category('catering-salads','Catering · Salads');
['Caesar','Caesar with Grilled Chicken','Garden Salad','Greek Pasta Salad','Balsamic Ravioli Salad','Mesclun Salad with Goat Cheese, Walnuts, Dried Cranberries, Crouton'].forEach(name => add(2,'catering-salads',null,name,'',name.startsWith('Mesclun') ? 'Goat Cheese|Walnuts|Dried Cranberries|Crouton' : '',['Serving counts and minimum tray quantities are not listed.'],sizes('Half','Full')));
category('catering-pasta','Catering · Pasta');
['Penne Vodka','Rigatoni Bolognese','Linguine with Garlic & Oil','Stuffed Shells','Mac and Cheese','Rice and Veggies','Penne Marinara','Penne Primavera','Baked Ziti','Rice and Beans','Tortellini Alfredo','Cavatelli & Broccoli with Sun Dried Tomatoes','Tortellini & Broccoli, Sun Dried Tomatoes, and Garlic and Onions','Rigatoni and Broccoli with Garlic & Oil','Penne with Zucchini Sauce Red'].forEach(name => add(2,'catering-pasta',null,name,'','',['No portion sizes, serving counts or minimum quantities printed for this section.'],[variant('Portion pending confirmation',{unit:null,min_quantity:null})]));
category('breakfast-catering','Breakfast Catering');
add(1,'breakfast-catering',null,'Continental','Assorted Sliced Bagels. Choice of 2 Homemade Cream Cheeses, Butter & Jelly. Paper Goods & Cutlery.', 'Assorted Sliced Bagels|Butter|Jelly',['Two homemade cream cheese flavors are not named. Beverage inclusions intentionally omitted from food catalog.'],[variant('Per person',{unit:'person',min_quantity:10})]);
add(1,'breakfast-catering',null,'Deluxe Continental','Assorted Sliced Bagels. Choice of 3 Homemade Cream Cheeses, Butter & Jelly, Sliced Fruit. Paper Goods And Cutlery.', 'Assorted Sliced Bagels|Butter|Jelly|Sliced Fruit',['Three homemade cream cheese flavors are not named. Beverage inclusions intentionally omitted from food catalog.'],[variant('Per person',{unit:'person',min_quantity:10})]);
add(1,'breakfast-catering',null,'Hot Breakfast Buffet','Scrambled Eggs, Home Fries, Pancakes or French Toast, Bagels, Butter & Jelly, Cream Cheese, Maple Syrup, Fruit or Muffins, Paper Goods And Cutlery. Smaller Sizes Available.', 'Scrambled Eggs|Home Fries|Bagels|Butter|Jelly|Cream Cheese|Maple Syrup',['Smaller sizes are mentioned without quantities. Beverage inclusions intentionally omitted.'],[variant('Per person',{unit:'person',min_quantity:20})]).option_groups=[group('Breakfast choice','preparation',['Pancakes','French Toast'],1),group('Side','side',['Fruit','Muffins'],1)];
category('catering-platters','Catering · Platters');
[
 ['Wrap Platter','Choice of 4 Wraps. Includes Potato/Macaroni or Tossed/Caesar salad.',15,15,4],
 ['Sandwich Platter','Choice of 3 Sandwiches. Includes Potato/Macaroni or Tossed/Caesar Salad.',12,15,3],
 ['Panini Platter','Choice of 3 Paninis Includes Potato/Macaroni or Tossed/Caesar Salad.',12,15,3]
].forEach(([name,d,lo,hi,count]) => {
  const p=add(1,'catering-platters',null,name,d,'',[`The ${count} permitted varieties and slash-separated side combinations need confirmation.`],[variant('Platter',{unit:'platter',serves_min:lo,serves_max:hi,min_quantity:null})]);
  p.variety_count=count;
});
category('catering-heros','Catering · Heros');
[
 ['American','Ham|Turkey|Roast Beef|Swiss|American Cheese|Lettuce|Tomatoes'],
 ['Italian','Ham|Salami|Pepperoni|Sopresatta|Mortadella|Provolone|Lettuce|Roasted Peppers'],
 ['Deluxe Italian','Prosciutto|Sopresatta|Ham Cappy|Grilled Egg Plant|Fresh Mozzarella|Arugula|Roasted Pepper'],
 ['Grilled or Fried Chicken Cutlets','Fresh Mozzarella|Lettuce|Roasted Peppers'],
 ['Buffalo Hero','Buffalo Chicken|Ranch Dressing|Bacon|Lettuce|Tomatoes|Blue Cheese Crumble'],
 ['Grilled or Fried Eggplant','Mozzarella|Baby Spinach|Roast Peppers'],
 ['Grilled Chicken Supreme','Grilled Chicken|Broccoli Rabe (in season)|Mozzarella|Sundried Tomato'],
 ['Balsamic Grilled Vegetable','Grilled Vegetables|Mozzarella|Baby Spinach']
].forEach(([name,i])=>{
 const d=name==='Buffalo Hero' ? 'Buffalo Chicken, Ranch Dressing, Bacon, Bacon, Lettuce, Tomatoes, Blue Cheese Crumble' : i.replaceAll('|',', ');
 const issues=['Confirm Potato / Macaroni salad inclusion. Special shapes and Bagel Wheels have unspecified additional charges.'];
 if(name==='Buffalo Hero') issues.push('Bacon is printed twice; stored once as a removable ingredient.');
 const p=add(1,'catering-heros',null,name,`${d}. Includes: Potato / Macaroni Salads and Paper Products. Available from 3–6 feet. Prices are by the foot.`,i,issues,[variant('By the foot',{unit:'foot',min_quantity:3,max_quantity:6})]);
 p.option_groups=[group('Special shape','shape',['Numbers','Letters','Circles','Shapes','Bagel Wheels'])];
 if(name==='Grilled or Fried Chicken Cutlets') p.option_groups.push(group('Chicken cutlets','preparation',['Grilled Chicken Cutlets','Fried Chicken Cutlets'],1));
 if(name==='Grilled or Fried Eggplant') p.option_groups.push(group('Eggplant','preparation',['Grilled Eggplant','Fried Eggplant'],1));
});

module.exports = {
  version: 1, categories, products,
  sources: [
    {id:'photo-1',filename:'42b24fbd-3564-4605-a101-085cc6dc0e76.jpeg',description:'Breakfast catering, platters and heros'},
    {id:'photo-2',filename:'21a76544-d4fa-4f21-ba3a-bfd40327948f.jpeg',description:'Catering appetizers, salads and pasta'},
    {id:'photo-3',filename:'1c59c989-e57d-43eb-ad85-c25154cdd90b.jpeg',description:'Rolls, wraps, heros and salads; photographed sideways'},
    {id:'photo-4',filename:'9ab9f5c6-b6ca-4ddb-8a41-a8dd34cee2d3.jpeg',description:'Breakfast sandwiches, omelets and platters'}
  ],
  global_issues: [
    {source_id:'photo-1',note:'Left adjacent panel is cropped; its isolated prices cannot identify additional products. Right panel is also cropped.'},
    {source_id:'photo-3',note:'Left adjacent breakfast column is cropped. Do not invent its missing names; use photo 4 for overlapping readable entries. Bottom salad continuation is clipped.'},
    {source_id:'photo-4',note:'Right adjacent sandwich panel is cropped; use photo 3 for readable overlapping entries.'},
    {source_id:'photo-4',note:'Printed 22 is a Chocolate Chip or Blueberry pancake add-on, modeled as topping choices rather than a standalone food product.'},
    {source_id:'photo-1',note:'Historical beverage inclusions (coffee service, coffee, juice) are omitted from food descriptions and options as requested. They are not represented as products.'}
  ]
};
