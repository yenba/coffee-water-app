import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { PreferencesProvider } from "../utils/PreferencesContext";
import CustomRecipe from "./CustomRecipe";
import RecipePicker from "./RecipePicker";
import Concentrate from "./Concentrate";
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

describe("mixed hardness salts", () => {
  it("shows both salts on a recipe card and carries over to the builder", () => {
    window.localStorage.setItem(STORAGE_KEYS.recipes, JSON.stringify([{ name: "My Water", gh: 80, kh: 40 }]));
    renderAt("/");
    fireEvent.change(screen.getByLabelText("Second Hardness Salt"), { target: { value: "calcium-chloride" } });
    expect((screen.getByLabelText(/GH From Second Salt/) as HTMLInputElement).value).toBe("30");
    expect(screen.getAllByText(/hardness, 70%/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/hardness, 30%/).length).toBeGreaterThan(0);
    expect(window.localStorage.getItem(STORAGE_KEYS.secondHardnessSalt)).toBe("calcium-chloride");
  });

  it("clears the second salt when it becomes the main salt", () => {
    window.localStorage.setItem(STORAGE_KEYS.secondHardnessSalt, "calcium-chloride");
    renderAt("/custom");
    expect(screen.getByText("Hardness (70%)")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Hardness Solution"), { target: { value: "calcium-chloride" } });
    expect(screen.queryByText("Hardness (70%)")).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.secondHardnessSalt)).toBeNull();
  });
});

describe("Concentrates page", () => {
  function renderConcentrate() {
    return render(
      <PreferencesProvider>
        <MemoryRouter initialEntries={["/concentrate"]}>
          <Routes>
            <Route path="/concentrate" element={<Concentrate />} />
          </Routes>
        </MemoryRouter>
      </PreferencesProvider>,
    );
  }

  it("gives mL of each concentrate for the chosen recipe", () => {
    window.localStorage.setItem(STORAGE_KEYS.recipes, JSON.stringify([{ name: "Test Water", gh: 80, kh: 40 }]));
    renderConcentrate();
    fireEvent.change(screen.getByLabelText("Recipe"), { target: { value: "Test Water" } });

    // 80 ppm GH in 1 L is 0.197 g Epsom salt; 10 g in 500 mL is 0.02 g/mL
    const hardness = screen.getByRole("region", { name: "Hardness concentrate" });
    expect(hardness.querySelector("output")?.textContent).toBe("9.85");
    expect(hardness.textContent).toContain("One bottle makes about 50.8 L");
    const buffer = screen.getByRole("region", { name: "Buffer concentrate" });
    expect(buffer.querySelector("output")?.textContent).toBe("3.36");
    expect(window.localStorage.getItem(STORAGE_KEYS.concentrateRecipe)).toBe('"Test Water"');
  });

  it("follows a stronger bottle", () => {
    window.localStorage.setItem(STORAGE_KEYS.recipes, JSON.stringify([{ name: "Test Water", gh: 80, kh: 40 }]));
    window.localStorage.setItem(STORAGE_KEYS.concentrateRecipe, '"Test Water"');
    renderConcentrate();
    const hardness = screen.getByRole("region", { name: "Hardness concentrate" });
    const salt = hardness.querySelectorAll("input")[1];
    fireEvent.change(salt, { target: { value: "20" } });
    expect(hardness.querySelector("output")?.textContent).toBe("4.93");
  });

  it("shows a dash for an empty bottle", () => {
    renderConcentrate();
    const buffer = screen.getByRole("region", { name: "Buffer concentrate" });
    fireEvent.change(buffer.querySelectorAll("input")[1], { target: { value: "0" } });
    expect(buffer.querySelector("output")?.textContent).toBe("—");
  });

  it("adds a bottle for a second hardness salt", () => {
    window.localStorage.setItem(STORAGE_KEYS.secondHardnessSalt, "calcium-chloride");
    renderConcentrate();
    expect(screen.getByRole("region", { name: "Hardness (70% of GH) concentrate" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Hardness (30% of GH) concentrate" })).toBeTruthy();
  });
});
