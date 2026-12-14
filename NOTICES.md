# Code and artwork

The original component and screen code is available under the [MIT License](LICENSE). The license travels with each TSX file. Product names and marks belong to their respective owners. The code license does not grant trademark rights or imply an endorsement.

## Provider assets

The public source files preserve the component props and use their built-in fallback when approved artwork is absent. To include a provider badge, obtain the appropriate image for your app and locale, then set the indicated local constant in the TSX file to a React Native image source, for example `require('./badge.png')`. Preserve the asset’s proportions, clear space and attribution.

| Catalog source | Local image setting | Provider guidance |
| --- | --- | --- |
| [AppStoreButton.tsx](https://riffui.com/code/AppStoreButton.tsx) | `appStore` | [Apple](https://developer.apple.com/app-store/marketing/guidelines/) |
| [GooglePlayButton.tsx](https://riffui.com/code/GooglePlayButton.tsx) | `googlePlay` | [Google Play](https://partnermarketinghub.withgoogle.com/brands/google-play/google-play/lockups-icons-badges/#badges) |
| [StoreChooser.tsx](https://riffui.com/code/StoreChooser.tsx) | `appStore` and `googlePlay` | Use each store’s approved badge |
| [MicrosoftSignIn.tsx](https://riffui.com/code/MicrosoftSignIn.tsx) | `microsoftSymbol` | [Microsoft](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-branding-in-apps) |
| [SocialAuthButton.tsx](https://riffui.com/code/SocialAuthButton.tsx) | `google` or the `icon` prop | [Google Identity](https://developers.google.com/identity/branding-guidelines) |

App Store is a service mark of Apple Inc. Google Play and the Google Play logo are trademarks of Google LLC.

## Included marks

- The GitHub mark in [SocialAuthButton](native/SocialAuthButton.tsx) comes from [Primer Octicons](https://github.com/primer/octicons). Its MIT license and copyright notice are included in the file.
- The [Telegram components](CATALOG.md#telegram) use the [official Telegram logo](https://telegram.org/tour/screenshots), embedded as a PNG for offline use. Riff UI is independently developed and has no affiliation with Telegram. The star illustration is original Riff UI artwork.

## Demo content

The website’s photos, audio and font files are excluded from this repository. Some examples display abstract shapes or initials. Supply your own media when adapting them to an app.
