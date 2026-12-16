import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { PreferencesProvider } from "../utils/PreferencesContext";
import CustomRecipe from "./CustomRecipe";
import RecipePicker from "./RecipePicker";
import { STORAGE_KEYS } from "../utils/storage";

function renderAt(path: string) {
  return render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<RecipePicker />} />
          <Route path="/custom" element={<CustomRecipe />} />
        </Routes>
      </MemoryRouter>
    </PreferencesProvider>,
  );
}

const savedRecipes = () => JSON.parse(window.localStorage.getItem(STORAGE_KEYS.recipes) ?? "[]");

describe("Recipe Builder edit flow", () => {
  it("uses edited GH and replaces the recipe on save, including a rename", () => {
    window.localStorage.setItem(STORAGE_KEYS.recipes, JSON.stringify([{ name: "My Water", gh: 80, kh: 40 }]));
    renderAt("/custom?name=My+Water&gh=80&kh=40&edit=1");

    expect(screen.getByText('Editing "My Water". Saving replaces it.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Desired GH/), { target: { value: "100" } });
    expect(screen.getByText("GH 100 ppm")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Recipe Name"), { target: { value: "My Water v2" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(savedRecipes()).toEqual([{ name: "My Water v2", gh: 100, kh: 40 }]);
    // The builder's own saved values are untouched
    expect(window.localStorage.getItem(STORAGE_KEYS.customGH)).toBeNull();
  });

  it("ignores an invalid shared link and does not save it", () => {
    renderAt("/custom?name=Nice+Water&gh=abc&kh=40");
    expect(screen.getByText(/They were ignored/)).toBeTruthy();
    expect((screen.getByLabelText("Recipe Name") as HTMLInputElement).value).toBe("");
  });

  it("refuses a built-in recipe name", () => {
    renderAt("/custom?name=Dr.+Pavlis&gh=0&kh=50");
    fireEvent.click(screen.getByRole("button", { name: "Save Recipe" }));
    expect(screen.getByText(/is a built-in recipe/)).toBeTruthy();
    expect(savedRecipes()).toEqual([]);
  });
});

describe("damaged storage", () => {
  it("still renders the Recipe Picker", () => {
    window.localStorage.setItem(STORAGE_KEYS.recipes, '[{"name":"Broken","gh":null,"kh":40},{"name":"Fine","gh":10,"kh":20}]');
    window.localStorage.setItem(STORAGE_KEYS.bufferSalt, "renamed-salt");
    window.localStorage.setItem(STORAGE_KEYS.pickerMaxGH, '"lots"');
    renderAt("/");
    expect(screen.getByText("Fine")).toBeTruthy();
    expect(screen.queryByText("Broken")).toBeNull();
    expect(screen.getAllByText(/Baking Soda/).length).toBeGreaterThan(0);
  });

  it("survives a non-array recipe list", () => {
    window.localStorage.setItem(STORAGE_KEYS.recipes, '{"oops":true}');
    renderAt("/");
    expect(screen.getByText("Dr. Pavlis")).toBeTruthy();
  });
});
