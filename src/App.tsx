import { createElement, isValidElement } from 'react'
import { Route, Routes, Navigate } from 'react-router-dom'
import Layout from '@/app/Layout'
import { modules } from '@/modules'
import { PinGate } from '@/modules/auth/api'
import { SyncProvider } from '@/modules/sync/api'

export default function App() {
  return (
    <PinGate>
      <SyncProvider>
      <Routes>
        <Route element={<Layout />}>
          {modules.flatMap(m => m.routes.map(r => (
            <Route key={r.path} path={r.path} element={isValidElement(r.element) ? r.element : createElement(r.element as React.ComponentType)} />
          )))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      </SyncProvider>
    </PinGate>
  )
}
