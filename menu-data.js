/* Canonical sample menu, transcribed from the existing index.html.
 * Integer cents only. Do not change stable IDs after launch.
 * Optional single/multi groups support priceCents surcharges; none are invented here.
 * Choices below use only ingredients/bread named in the original menu.
 * Confirm all prices, choices, and taxable flags with the owner before production.
 * Classic script + CommonJS keeps file:// preview and dependency-free tests working.
 */
(function (root) {
  "use strict";
  const menu = {
    version: 1,
    config: {
      demo: true,
      orderingEnabled: true,
      // null means unknown, NOT tax-free. Future: { label: "Sales tax", rateBasisPoints: ... }.
      tax: null
    },
    products: [
  {
    "id": "bagel-cream-cheese",
    "name": "Bagel with cream cheese",
    "category": "breakfast",
    "description": "Your choice of bagel with a generous spread of cream cheese.",
    "priceCents": 450,
    "pricePrefix": "",
    "image": null,
    "available": true,
    "taxable": null,
    "allowInstructions": true,
    "optionGroups": []
  },
  {
    "id": "bacon-egg-cheese",
    "name": "Bacon, egg & cheese",
    "category": "breakfast",
    "description": "A breakfast classic on your favorite bagel or roll.",
    "priceCents": 750,
    "pricePrefix": "",
    "image": null,
    "available": true,
    "taxable": null,
    "allowInstructions": true,
    "optionGroups": [
      {
        "id": "bread",
        "name": "Bread",
        "type": "single",
        "required": true,
        "choices": [
          {
            "id": "bagel",
            "name": "Bagel",
            "priceCents": 0
          },
          {
            "id": "roll",
            "name": "Roll",
            "priceCents": 0
          }
        ]
      },
      {
        "id": "cheese",
        "name": "Cheese preference",
        "type": "single",
        "required": false,
        "choices": [
          {
            "id": "no-cheese",
            "name": "No cheese",
            "priceCents": 0
          }
        ]
      }
    ]
  },
  {
    "id": "sausage-egg-cheese",
    "name": "Sausage, egg & cheese",
    "category": "breakfast",
    "description": "Eggs, sausage, and melted cheese. A good start to any day.",
    "priceCents": 750,
    "pricePrefix": "",
    "image": null,
    "available": true,
    "taxable": null,
    "allowInstructions": true,
    "optionGroups": [
      {
        "id": "cheese",
        "name": "Cheese preference",
        "type": "single",
        "required": false,
        "choices": [
          {
            "id": "no-cheese",
            "name": "No cheese",
            "priceCents": 0
          }
        ]
      }
    ]
  },
  {
    "id": "veggie-breakfast",
    "name": "The veggie breakfast",
    "category": "breakfast",
    "description": "Eggs, peppers, onions, and cheese on a bagel or roll.",
    "priceCents": 700,
    "pricePrefix": "",
    "image": null,
    "available": true,
    "taxable": null,
    "allowInstructions": true,
    "optionGroups": [
      {
        "id": "bread",
        "name": "Bread",
        "type": "single",
        "required": true,
        "choices": [
          {
            "id": "bagel",
            "name": "Bagel",
            "priceCents": 0
          },
          {
            "id": "roll",
            "name": "Roll",
            "priceCents": 0
          }
        ]
      },
      {
        "id": "cheese",
        "name": "Cheese preference",
        "type": "single",
        "required": false,
        "choices": [
          {
            "id": "no-cheese",
            "name": "No cheese",
            "priceCents": 0
          }
        ]
      },
      {
        "id": "omit",
        "name": "Leave off",
        "type": "multi",
        "required": false,
        "choices": [
          {
            "id": "peppers",
            "name": "No peppers",
            "priceCents": 0
          },
          {
            "id": "onions",
            "name": "No onions",
            "priceCents": 0
          }
        ]
      }
    ]
  },
  {
    "id": "turkey-club",
    "name": "The turkey club",
    "category": "sandwiches",
    "description": "Turkey, bacon, lettuce, tomato, and mayo on your choice of bread.",
    "priceCents": 1150,
    "pricePrefix": "",
    "image": null,
    "available": true,
    "taxable": null,
    "allowInstructions": true,
    "optionGroups": [
      {
        "id": "omit",
        "name": "Leave off",
        "type": "multi",
        "required": false,
        "choices": [
          {
            "id": "bacon",
            "name": "No bacon",
            "priceCents": 0
          },
          {
            "id": "lettuce",
            "name": "No lettuce",
            "priceCents": 0
          },
          {
            "id": "tomato",
            "name": "No tomato",
            "priceCents": 0
          },
          {
            "id": "mayo",
            "name": "No mayo",
            "priceCents": 0
          }
        ]
      }
    ]
  },
  {
    "id": "italian-hero",
    "name": "Italian hero",
    "category": "sandwiches",
    "description": "Ham, salami, provolone, lettuce, tomato, and Italian dressing.",
    "priceCents": 1250,
    "pricePrefix": "",
    "image": null,
    "available": true,
    "taxable": null,
    "allowInstructions": true,
    "optionGroups": [
      {
        "id": "cheese",
        "name": "Cheese preference",
        "type": "single",
        "required": false,
        "choices": [
          {
            "id": "no-cheese",
            "name": "No cheese",
            "priceCents": 0
          }
        ]
      },
      {
        "id": "omit",
        "name": "Leave off",
        "type": "multi",
        "required": false,
        "choices": [
          {
            "id": "lettuce",
            "name": "No lettuce",
            "priceCents": 0
          },
          {
            "id": "tomato",
            "name": "No tomato",
            "priceCents": 0
          },
          {
            "id": "italian-dressing",
            "name": "No italian dressing",
            "priceCents": 0
          }
        ]
      }
    ]
  },
  {
    "id": "grilled-chicken",
    "name": "Grilled chicken sandwich",
    "category": "sandwiches",
    "description": "Grilled chicken, lettuce, tomato, and your favorite dressing.",
    "priceCents": 1100,
    "pricePrefix": "",
    "image": null,
    "available": true,
    "taxable": null,
    "allowInstructions": true,
    "optionGroups": [
      {
        "id": "omit",
        "name": "Leave off",
        "type": "multi",
        "required": false,
        "choices": [
          {
            "id": "lettuce",
            "name": "No lettuce",
            "priceCents": 0
          },
          {
            "id": "tomato",
            "name": "No tomato",
            "priceCents": 0
          }
        ]
      }
    ]
  },
  {
    "id": "build-your-own",
    "name": "Build your own",
    "category": "sandwiches",
    "description": "Pick your bread, deli meat, cheese, and toppings.",
    "priceCents": 900,
    "pricePrefix": "From ",
    "image": null,
    "available": true,
    "taxable": null,
    "allowInstructions": true,
    "optionGroups": []
  },
  {
    "id": "hot-coffee",
    "name": "Hot coffee",
    "category": "sides",
    "description": "Small · add your sizes and options.",
    "priceCents": 250,
    "pricePrefix": "",
    "image": null,
    "available": true,
    "taxable": null,
    "allowInstructions": true,
    "optionGroups": []
  },
  {
    "id": "iced-coffee",
    "name": "Iced coffee",
    "category": "sides",
    "description": "Small · add your flavors and options.",
    "priceCents": 350,
    "pricePrefix": "",
    "image": null,
    "available": true,
    "taxable": null,
    "allowInstructions": true,
    "optionGroups": []
  },
  {
    "id": "deli-salads",
    "name": "Deli salads",
    "category": "sides",
    "description": "Sample side serving · list your selections.",
    "priceCents": 400,
    "pricePrefix": "",
    "image": null,
    "available": true,
    "taxable": null,
    "allowInstructions": true,
    "optionGroups": []
  },
  {
    "id": "chips-drinks",
    "name": "Chips & bottled drinks",
    "category": "sides",
    "description": "Starting price · list your selections.",
    "priceCents": 200,
    "pricePrefix": "From ",
    "image": null,
    "available": true,
    "taxable": null,
    "allowInstructions": true,
    "optionGroups": []
  }
]
  };
  if (typeof module !== "undefined" && module.exports) module.exports = menu;
  else root.PageBagelsMenu = menu;
})(typeof window !== "undefined" ? window : globalThis);
