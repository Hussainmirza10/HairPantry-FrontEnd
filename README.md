# Product Showcase App

A modern React-based web application for managing products using QR codes, with analytics and AWS integration.

## Features

- **Product Management**: Add and remove products by scanning QR codes
- **Image Upload**: Upload product images to AWS S3
- **Analytics Dashboard**: Track product statistics with interactive charts
- **Authentication**: AWS Cognito integration for user management
- **Responsive Design**: Modern UI that works on all devices

## Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Authentication**: AWS Cognito
- **Storage**: AWS S3 for images
- **Database**: PostgreSQL (backend integration)
- **Charts**: Recharts for analytics
- **QR Scanning**: QR Scanner library

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure AWS Amplify:
   - Update `src/utils/amplifyConfig.ts` with your AWS Cognito and S3 configuration
   - Replace the placeholder values with your actual AWS credentials

3. Start the development server:
   ```bash
   npm start
   ```

4. Open [http://localhost:3000](http://localhost:3000) to view the app

## Configuration

### AWS Cognito Setup
1. Create a User Pool in AWS Cognito
2. Create an App Client
3. Update the configuration in `src/utils/amplifyConfig.ts`

### S3 Bucket Setup
1. Create an S3 bucket for product images
2. Configure CORS policy
3. Update the bucket name in the configuration

## Project Structure

```
src/
├── components/          # Reusable UI components
├── pages/              # Main application pages
├── hooks/              # Custom React hooks
├── types/              # TypeScript type definitions
├── utils/              # Utility functions and configurations
└── App.tsx             # Main application component
```

## Features Overview

### Product Management
- Add products with QR code scanning
- Upload product images
- Remove products from inventory
- View product list with status

### Analytics Dashboard
- Product statistics overview
- Interactive charts and graphs
- Time-based filtering (week/month/year)
- Recent activity tracking

### Authentication
- AWS Cognito integration
- Secure user authentication
- User profile management

## Development

The app uses:
- **React 18** with TypeScript for type safety
- **Tailwind CSS** for styling
- **React Router** for navigation
- **AWS Amplify** for backend integration
- **Recharts** for data visualization

## Deployment

1. Build the production version:
   ```bash
   npm run build
   ```

2. Deploy to your preferred hosting platform (AWS S3, Netlify, Vercel, etc.)

## License

This project is licensed under the MIT License.
