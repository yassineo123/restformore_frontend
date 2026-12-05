Pod::Spec.new do |s|
  s.name = 'RestForMoreDeviceApps'
  s.version = '1.0.0'
  s.summary = 'Local app selection for RestForMore'
  s.description = 'Shows the Apple Family Controls app picker.'
  s.author = 'RestForMore'
  s.homepage = 'https://docs.expo.dev/modules/'
  s.license = { :type => 'Proprietary' }
  s.source = { :path => '.' }
  s.platforms = { :ios => '16.0' }
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'FamilyControls', 'ManagedSettings', 'SwiftUI', 'UIKit'
  s.source_files = '**/*.{h,m,mm,swift}'
end
