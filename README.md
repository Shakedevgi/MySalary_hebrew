# 💰 MySalary - Shift & Salary Tracker

A modern, user-friendly web application for tracking work shifts, calculating salaries, and managing allowances. Built with vanilla JavaScript, featuring a beautiful light blue theme and responsive design.

![MySalary App](https://img.shields.io/badge/Status-Active-brightgreen)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow)
![CSS](https://img.shields.io/badge/CSS3-Modern-blue)
![HTML](https://img.shields.io/badge/HTML5-Semantic-orange)

## ✨ Features

### 📊 **Shift Management**
- **Add shifts** with date, hours, hourly rate, and shift type
- **Multiple shift types**: Day, Night, Saturday, Custom
- **Automatic calculations** with overtime support
- **Edit and delete** existing shifts
- **Monthly calendar view** with navigation

### 💵 **Salary Calculations**
- **Overtime support** with configurable tiers (OT1, OT2)
- **Shift multipliers** for night shifts and weekends
- **Real-time preview** of shift earnings
- **Monthly totals** and summaries

### 🎯 **Allowances System**
- **Per-hour allowances** (travel, meals, etc.)
- **Per-shift allowances** (bonuses, incentives)
- **Per-day allowances** (daily stipends)
- **Per-month allowances** (monthly bonuses)
- **Easy management** with add/remove functionality

### 📈 **Reports & Analytics**
- **Monthly reports** with detailed breakdowns
- **Visual charts** showing hours distribution
- **CSV export** functionality
- **Gross salary calculations** including all allowances
- **Hours categorization** (Regular, OT1, OT2, Night, Saturday, Custom)

### ⚙️ **Settings & Configuration**
- **Flexible pay modes**: Hourly, Daily, Monthly
- **Customizable overtime tiers** and percentages
- **Default shift hours** and rates
- **Night and weekend shift percentages**
- **Persistent settings** with localStorage

## 🚀 Getting Started

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- No server required - runs entirely in the browser

### Installation
1. **Clone or download** the repository
2. **Open `index.html`** in your web browser
3. **Start tracking** your shifts immediately!

```bash
# If using git
git clone <repository-url>
cd MySalary_ex
open index.html
```

## 📱 How to Use

### 1. **Adding a Shift**
1. Select the **date** of your shift
2. Enter **hours worked** and **hourly rate**
3. Choose **shift type** (Day/Night/Saturday/Custom)
4. Set **shift percentage** (100% for regular, 150% for night, etc.)
5. Add optional **notes**
6. Click **"הוסף משמרת ושמור"** (Add Shift and Save)

### 2. **Managing Allowances**
1. Go to the **"תוספות (Allowances)"** section
2. Enter **allowance name** and **amount**
3. Select **calculation type**:
   - **Per hour**: Applied to each hour worked
   - **Per shift**: Applied to each shift
   - **Per day**: Applied to each day with shifts
   - **Per month**: Applied once per month
4. Click **"הוסף תוספת"** (Add Allowance)

### 3. **Viewing Reports**
1. Navigate to **"Monthly Reports"** section
2. View **gross summary** with all calculations
3. Check **hours breakdown** by category
4. See **visual chart** of hours distribution
5. **Export to CSV** for external use

### 4. **Configuring Settings**
1. Go to **"הגדרות"** (Settings) section
2. Set your **base hourly rate**
3. Configure **overtime tiers** and percentages
4. Set **night and weekend** shift percentages
5. Enable **default hours** for quick entry
6. Click **"שמור הגדרות"** (Save Settings)

## 🎨 Design Features

### **Modern UI/UX**
- **Light blue theme** with professional gradients
- **Responsive design** that works on all devices
- **Smooth animations** and hover effects
- **Clean typography** with Inter font family
- **Intuitive navigation** with clear visual hierarchy

### **User Experience**
- **Real-time calculations** and previews
- **Persistent data** with browser localStorage
- **Hebrew language support** with RTL layout
- **Keyboard-friendly** form interactions
- **Touch-optimized** for mobile devices

## 🔧 Technical Details

### **Technologies Used**
- **HTML5** - Semantic markup
- **CSS3** - Modern styling with CSS Grid and Flexbox
- **Vanilla JavaScript** - No frameworks, pure JS
- **Chart.js** - For data visualization
- **localStorage** - Client-side data persistence

### **Browser Compatibility**
- ✅ Chrome 60+
- ✅ Firefox 55+
- ✅ Safari 12+
- ✅ Edge 79+

### **Data Storage**
- All data is stored locally in your browser
- No server or database required
- Data persists between browser sessions
- Export functionality for backup

## 📊 Data Structure

### **Shift Object**
```javascript
{
  id: "unique-uuid",
  date: "2024-01-15",
  hours: 8.5,
  baseWage: 34.32,
  shiftType: "יום",
  shiftPercent: 100,
  note: "Optional note"
}
```

### **Allowance Object**
```javascript
{
  id: "unique-uuid",
  name: "Travel Allowance",
  amount: 25.00,
  unit: "shift" // hour, shift, day, month
}
```

## 🛠️ Customization

### **Modifying Colors**
Edit the CSS variables in `style.css`:
```css
:root {
  --brand: #3b82f6;        /* Primary blue */
  --brand-light: #dbeafe;  /* Light blue */
  --brand-dark: #1e40af;   /* Dark blue */
  --bg: #f0f8ff;           /* Background */
}
```

### **Adding New Features**
The app is built with modular JavaScript - you can easily extend functionality by:
1. Adding new form fields in `index.html`
2. Updating the calculation functions in `app.js`
3. Styling new elements in `style.css`

## 📝 License

This project is open source and available under the [MIT License](LICENSE).

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📞 Support

If you encounter any issues or have questions:
1. Check the browser console for errors
2. Ensure you're using a modern browser
3. Try clearing browser cache and localStorage
4. Create an issue in the repository

## 🎯 Roadmap

- [ ] Dark mode toggle
- [ ] Multiple language support
- [ ] Data import/export
- [ ] Advanced reporting features
- [ ] Mobile app version
- [ ] Cloud sync functionality

---

**Made with ❤️ for efficient salary tracking**
